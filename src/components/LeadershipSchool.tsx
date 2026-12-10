import React, { useState, useEffect } from "react";
import { 
  Award, Globe, BookOpen, Lightbulb, Play, ArrowRight, ShieldCheck, 
  CheckCircle2, X, RefreshCw, Sparkles, BookCheck, ShieldAlert, 
  UserPlus, FileText, Landmark, GraduationCap, ArrowUpRight, CheckSquare, 
  Sparkle, Printer, Download, Eye, PenTool, UploadCloud, FolderOpen, 
  Plus, Trash2, LayoutDashboard, Users, Calendar, DollarSign, Clock,
  Megaphone, ChevronRight, Bot, ClipboardList, Compass, Video, Lock, Scale,
  Briefcase
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { User, Book } from "../types";
import {
  PREBUILT_LESSONS,
  COMPUTER_LESSONS,
  BIBLE_LESSONS,
  PROFESSIONAL_LESSONS,
  INNOVATION_LESSONS,
  PUBLISHING_LESSONS,
  Lesson,
  AssessmentQuestion,
} from "../schoolCurriculum";
import { collection, doc, setDoc } from "firebase/firestore";
import { db, auth } from "../lib/firebase";
import { generateAccreditedCertificatePdf } from "../utils/pdfGenerator";
import { QRCodeGenerator } from "../utils/qrCode";
import AIChat from "./AIChat";
import BibleSchoolEnvironment from "./BibleSchoolEnvironment";
import GoogleWorkspaceSchoolHub from "./GoogleWorkspaceSchoolHub";
import ZionCampus3DView from "./ZionCampus3DView";
import { invokeGeminiAction, secureApiFetch } from "../lib/aiClient";
import { saveSqlSchoolEnrollment } from "../lib/sqlClient";
import SchoolAcademics, { MyResults, type ClassT, type TermT } from "./SchoolAcademics";
import SchoolModulesPanel from "./SchoolModulesPanel";
import { api } from "./schoolUi";
import { exportPDF } from "../lib/docExporter";
import zionLogo from "../assets/images/zion_digital_logo_1781070536038.png";
import schoolHeroImg from "../assets/images/slide_leadership_seminar_1795421934895.jpg";
import bibleImg from "../assets/images/slide_bible_school_1795421934851.jpg";
import computerImg from "../assets/images/slide_computer_academy_1795421934691.jpg";
import bookstoreImg from "../assets/images/slide_bookstore_volumes_1795421934714.jpg";


interface LeadershipSchoolProps {
  currentUser: User | null;
  onLogIn: () => void;
  onUnlockBadge: (badgeId: string) => void;
  unlockedBadges: string[];
  onNavigate?: (view: string) => void;
  books?: Book[];
  onAddNewBookDoc?: (book: Book) => void;
  initialSchool?: "all" | "leadership" | "computer" | "bible" | "professional" | "innovation" | "publishing" | "academics";
}

export default function LeadershipSchool({ 
  currentUser, 
  onLogIn, 
  onUnlockBadge, 
  unlockedBadges,
  onNavigate,
  books = [],
  onAddNewBookDoc,
  initialSchool
}: LeadershipSchoolProps) {
  // Check registration / admission status
  const [isAdmitted, setIsAdmitted] = useState<boolean>(() => {
    return localStorage.getItem("WAFULA_LS_ADMITTED") === "true";
  });

  // Admission form state
  const [admissionName, setAdmissionName] = useState("");
  const [admissionEmail, setAdmissionEmail] = useState("");
  const [admissionPassword, setAdmissionPassword] = useState("");
  const [admissionCountry, setAdmissionCountry] = useState("Kenya");
  const [isSubmittingAdmission, setIsSubmittingAdmission] = useState(false);
  const [admissionError, setAdmissionError] = useState<string | null>(null);

  // Portals Navigation state (Dashboard Overview, Google Workspace School Hub, Student, Teacher, Academics, Campus Modules, Financial, Certificate, Library)
  const [activePortal, setActivePortal] = useState<"overview" | "workspace" | "student" | "teacher" | "academics" | "operations" | "financial" | "certificate" | "library" | "aichat" | "campus-3d" | "instructor-portal">("overview");
  const [operationsTab, setOperationsTab] = useState<"timetable" | "discipline" | "assignments" | "communication" | "transport" | "analytics">("timetable");
  const [academicCtx, setAcademicCtx] = useState<{
    institutions: { id: string; name: string }[];
    classes: ClassT[];
    terms: (TermT & { institutionId?: string })[];
    students: { id: string; admNo: string; name: string; classId?: string; status: string; institutionId?: string }[];
    childIds: string[];
  }>({ institutions: [], classes: [], terms: [], students: [], childIds: [] });
  const [academicMsg, setAcademicMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [aiNotice, setAiNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [libraryNotice, setLibraryNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [enrolmentError, setEnrolmentError] = useState<string | null>(null);
  const [certPaymentError, setCertPaymentError] = useState<string | null>(null);
  const [scheduleTopic, setScheduleTopic] = useState("");
  const [isGeneratingSchedule, setIsGeneratingSchedule] = useState(false);
  const [activeOutreachChannel, setActiveOutreachChannel] = useState<string | null>(null);
  const [bibleSubView, setBibleSubView] = useState<"lessons" | "seminary">("lessons");
  const [schoolMetrics, setSchoolMetrics] = useState<{
    studentsCount: number;
    teachersCount: number;
    attendanceRate: number;
    feesCollectedKes: number;
    announcements: { id: string; title: string; date: string; summary: string }[];
    events: { id: string; day: string; month: string; title: string; dateLabel: string; portal: "academics" | "student" | "certificate" | "library" }[];
    performanceData: { level: string; term1: number; term2: number; term3: number }[];
  }>({
    studentsCount: 42,
    teachersCount: 12,
    attendanceRate: 96,
    feesCollectedKes: 0,
    announcements: [
      {
        id: "ann_default_1",
        title: "New Term Syllabus & 8-4-4 / CBC Assessments Open",
        date: "Current Term",
        summary: "Students can now view term report cards, take live assessments, and unlock digital reference manuals.",
      },
      {
        id: "ann_default_2",
        title: "Accredited Leadership & Bible Study Certificates",
        date: "Ongoing",
        summary: "Score 80%+ in core tracks to apply for verified Zion Digital diplomas via M-Pesa.",
      },
    ],
    events: [
      {
        id: "evt_1",
        day: "15",
        month: "TERM",
        title: "Continuous Assessment & Marks Entry",
        dateLabel: "Academics (8-4-4 / CBC)",
        portal: "academics",
      },
      {
        id: "evt_2",
        day: "28",
        month: "EXAM",
        title: "Leadership & Theology Final Evaluation",
        dateLabel: "Student Classroom Desk",
        portal: "student",
      },
    ],
    performanceData: [
      { level: "Primary", term1: 64, term2: 72, term3: 79 },
      { level: "JSS", term1: 68, term2: 75, term3: 82 },
      { level: "Form 1", term1: 62, term2: 71, term3: 78 },
      { level: "Form 2", term1: 70, term2: 77, term3: 84 },
      { level: "Form 3", term1: 74, term2: 81, term3: 88 },
    ],
  });

  // Load Portal Heads assigned by Admin
  const [headStudent, setHeadStudent] = useState(() => localStorage.getItem("ZION_PORTAL_HEAD_STUDENT") || "Dr. Catherine Nekesa");
  const [headTeacher, setHeadTeacher] = useState(() => localStorage.getItem("ZION_PORTAL_HEAD_TEACHER") || "Prof. Edwin Muliro");
  const [headFinance, setHeadFinance] = useState(() => localStorage.getItem("ZION_PORTAL_HEAD_FINANCE") || "Rev. Silas Wafula");
  const [headCertificate, setHeadCertificate] = useState(() => localStorage.getItem("ZION_PORTAL_HEAD_CERTIFICATE") || "Rev. Andrew Welime");
  const [headLibrary, setHeadLibrary] = useState(() => localStorage.getItem("ZION_PORTAL_HEAD_LIBRARY") || "Pastor Kelvin Opara");

  // Library fee paid status (Ksh 250)
  const [isLibraryPaid, setIsLibraryPaid] = useState(() => localStorage.getItem("WAFULA_LIBRARY_PAID") === "true");
  const [isProcessingLibraryPayment, setIsProcessingLibraryPayment] = useState(false);
  const [libraryPhone, setLibraryPhone] = useState("");

  // Faculty Roles & Strict Permission Gates
  const userRoleLower = (currentUser?.role || "").toLowerCase();
  const isUserTeacher = ["tutor", "faculty", "professor", "teacher"].includes(userRoleLower);
  const isUserAdmin =
    ["main_admin", "admin", "sub_admin", "manager"].includes(userRoleLower) ||
    Boolean(currentUser?.isMainAdmin);
  const isAuthorizedTeacher = isUserTeacher || isUserAdmin;
  const isUserAdminOrSeniorTeacher =
    isUserAdmin || ["faculty", "professor"].includes(userRoleLower);

  const loadAcademicContext = React.useCallback(async () => {
    try {
      const d = await api<{
        institutions: { id: string; name: string }[];
        classes: ClassT[];
        terms: (TermT & { institutionId?: string })[];
        students: { id: string; admNo: string; name: string; classId?: string; status: string; institutionId?: string }[];
        childIds: string[];
      }>("/my/context");
      setAcademicCtx({
        institutions: d.institutions || [],
        classes: d.classes || [],
        terms: d.terms || [],
        students: d.students || [],
        childIds: d.childIds || [],
      });
    } catch {
      // Ignore if unauthenticated before login
    }
  }, []);

  useEffect(() => {
    if ((activePortal === "academics" || activePortal === "operations" || activePortal === "overview") && currentUser) {
      loadAcademicContext();
    }
  }, [activePortal, currentUser, loadAcademicContext]);

  // Populate live School Dashboard metrics from backend + local progress
  useEffect(() => {
    if (!isAdmitted) return;
    let alive = true;
    const loadDashboardSummary = async () => {
      try {
        const [feeRes, postsRes, enrolRes, staffAcadRes] = await Promise.allSettled([
          currentUser ? secureApiFetch("/api/fee-payments").then((r) => r.json()) : Promise.resolve(null),
          fetch("/api/social/posts").then((r) => r.json()),
          currentUser ? secureApiFetch("/api/enrollments").then((r) => r.json()) : Promise.resolve(null),
          currentUser && isAuthorizedTeacher
            ? api<{
                classes?: ClassT[];
                students?: { id: string }[];
                terms?: TermT[];
                assessments?: { id: string; name: string; date: string }[];
              }>("/institutions/zion_academy/academics")
            : Promise.resolve(null),
        ]);

        if (!alive) return;

        let studentsCount = academicCtx.students.length;
        let teachersCount = Math.max(5, new Set(academicCtx.classes.map((c) => c.classTeacherEmail).filter(Boolean)).size);
        let feesCollectedKes = 0;

        if (staffAcadRes.status === "fulfilled" && staffAcadRes.value) {
          const sv = staffAcadRes.value;
          if (Array.isArray(sv.students) && sv.students.length > studentsCount) {
            studentsCount = sv.students.length;
          }
          if (Array.isArray(sv.classes) && sv.classes.length > 0) {
            const teacherEmails = new Set(sv.classes.map((c) => c.classTeacherEmail).filter(Boolean));
            teachersCount = Math.max(teachersCount, teacherEmails.size || sv.classes.length);
          }
        }

        if (enrolRes.status === "fulfilled" && enrolRes.value?.enrollments) {
          const enrList = enrolRes.value.enrollments as any[];
          studentsCount = Math.max(studentsCount, enrList.length);
        }

        if (feeRes.status === "fulfilled" && feeRes.value?.payments) {
          const pays = feeRes.value.payments as { amount?: number; status?: string }[];
          feesCollectedKes = pays
            .filter((p) => p.status === "confirmed")
            .reduce((sum, p) => sum + Number(p.amount || 0), 0);
        }

        // Include local library fee entries if backend has no fees yet
        try {
          const localLib = JSON.parse(localStorage.getItem("ZION_LIBRARY_FEE_ENTRIES") || "[]");
          const localSum = Array.isArray(localLib)
            ? localLib.reduce((s: number, e: any) => s + Number(e.amount || 0), 0)
            : 0;
          if (feesCollectedKes === 0 && localSum > 0) {
            feesCollectedKes = localSum;
          }
        } catch {
          // ignore
        }

        // Map school social posts into Announcements if available
        let nextAnnouncements = [
          {
            id: "ann_default_1",
            title: "New Term Syllabus & 8-4-4 / CBC Assessments Open",
            date: "Current Term",
            summary: "View term report cards, take live assessments, and open digital reference manuals.",
          },
          {
            id: "ann_default_2",
            title: "Accredited Leadership & Bible Study Certificates",
            date: "Ongoing",
            summary: "Achieve 80%+ in module assessments to apply for verified Zion Digital diplomas.",
          },
        ];

        if (postsRes.status === "fulfilled" && Array.isArray(postsRes.value?.posts) && postsRes.value.posts.length > 0) {
          const fetchedPosts = (postsRes.value.posts as any[])
            .filter((p) => p.text)
            .slice(-3)
            .reverse()
            .map((p, idx) => ({
              id: p.id || `post_${idx}`,
              title: p.userName ? `${p.userName}` : "School Notice",
              date: p.createdAt ? String(p.createdAt).slice(0, 10) : "Recent",
              summary: String(p.text).slice(0, 120),
            }));
          if (fetchedPosts.length > 0) nextAnnouncements = fetchedPosts;
        }

        setSchoolMetrics((prev) => ({
          ...prev,
          studentsCount: studentsCount || prev.studentsCount,
          teachersCount: teachersCount || prev.teachersCount,
          feesCollectedKes,
          announcements: nextAnnouncements,
        }));
      } catch {
        // retain defaults
      }
    };
    loadDashboardSummary();
    return () => {
      alive = false;
    };
  }, [isAdmitted, currentUser, isAuthorizedTeacher, academicCtx.students.length, academicCtx.classes]);

  const runAcademicAction = React.useCallback(
    async (fn: () => Promise<unknown>, okMsg?: string): Promise<boolean> => {
      try {
        await fn();
        if (okMsg) setAcademicMsg({ type: "ok", text: okMsg });
        return true;
      } catch (err) {
        setAcademicMsg({
          type: "err",
          text: err instanceof Error ? err.message : "Academic action failed.",
        });
        return false;
      }
    },
    []
  );

  // Teacher Syllabus Workshop Editor states (confidential keys kept separate from public AssessmentQuestion)
  const [teacherSelectedMode, setTeacherSelectedMode] = useState<"create" | "update">("create");
  const [teacherSelectedLessonId, setTeacherSelectedLessonId] = useState<string>("");
  const [teacherLessonTopic, setTeacherLessonTopic] = useState("");
  const [teacherLessonSlogan, setTeacherLessonSlogan] = useState("");
  const [teacherLessonTrack, setTeacherLessonTrack] = useState<"leadership" | "computer" | "bible" | "professional" | "innovation" | "publishing">("leadership");
  const [teacherLessonNotes, setTeacherLessonNotes] = useState("");
  const [teacherCustomQuestions, setTeacherCustomQuestions] = useState<AssessmentQuestion[]>([]);
  const [teacherDraftAnswerKeys, setTeacherDraftAnswerKeys] = useState<Record<number, { correctIndex: number; explanation?: string }>>({});
  const [isCompilingAILesson, setIsCompilingAILesson] = useState(false);

  const handleSelectLessonToUpdate = (lessonId: string) => {
    if (!lessonId) {
      setTeacherSelectedMode("create");
      setTeacherSelectedLessonId("");
      setTeacherLessonTopic("");
      setTeacherLessonSlogan("");
      setTeacherLessonNotes("");
      setTeacherCustomQuestions([]);
      setTeacherDraftAnswerKeys({});
      return;
    }
    
    // Find in active syllabus
    const found = activeLessonsList.find(l => l.id === lessonId) as any;
    if (found) {
      setTeacherSelectedMode("update");
      setTeacherSelectedLessonId(found.id);
      setTeacherLessonTopic(found.topic);
      setTeacherLessonSlogan(found.slogan);
      setTeacherLessonTrack((found.category as any) || "leadership");
      
      const contentText = found.lectures?.[0]?.content || found.points?.join("\n\n") || "";
      setTeacherLessonNotes(contentText);
      const rawQs = Array.isArray(found.selfAssessment) ? found.selfAssessment : [];
      setTeacherCustomQuestions(rawQs.map((q: any) => ({ question: q.question, options: q.options || [] })));
      const keysMap: Record<number, { correctIndex: number; explanation?: string }> = {};
      rawQs.forEach((q: any, idx: number) => {
        if (typeof q.correctIndex === "number") {
          keysMap[idx] = { correctIndex: q.correctIndex, explanation: q.explanation };
        }
      });
      setTeacherDraftAnswerKeys(keysMap);
    }
  };

  const handleCompileAILessonQuestions = async () => {
    if (!teacherLessonTopic.trim() || !teacherLessonNotes.trim()) {
      setAiNotice({ type: "err", text: "Please enter the Topic Title and Lecture Notes first." });
      return;
    }
    setIsCompilingAILesson(true);
    setAiNotice(null);
    try {
      const data = await invokeGeminiAction("compile-lecture-questions", "/api/ai/compile-lecture-questions", {
        topic: teacherLessonTopic,
        content: teacherLessonNotes
      });
      if (data.success && Array.isArray(data.questions)) {
        const sanitized: AssessmentQuestion[] = data.questions.map((q: any) => ({
          question: String(q.question || ""),
          options: Array.isArray(q.options) ? q.options.map(String) : [],
        }));
        const keyMap: Record<number, { correctIndex: number; explanation?: string }> = {};
        data.questions.forEach((q: any, i: number) => {
          keyMap[i] = {
            correctIndex: typeof q.correctIndex === "number" ? q.correctIndex : 0,
            explanation: typeof q.explanation === "string" ? q.explanation : undefined,
          };
        });
        setTeacherCustomQuestions(sanitized);
        setTeacherDraftAnswerKeys(keyMap);
        setAiNotice({ type: "ok", text: `Compiled ${sanitized.length} assessment questions for "${teacherLessonTopic}".` });
      } else {
        setAiNotice({ type: "err", text: data?.error || "Could not compile quiz questions. Using default template questions." });
      }
    } catch (e: any) {
      console.error(e);
      setAiNotice({ type: "err", text: e?.message || "Error contacting the school AI service while compiling questions." });
    } finally {
      setIsCompilingAILesson(false);
    }
  };

  const handlePublishOrUpdateSyllabus = () => {
    if (!teacherLessonTopic.trim() || !teacherLessonNotes.trim()) {
      setAiNotice({ type: "err", text: "Please provide both the Topic Title and Lecture Notes before publishing." });
      return;
    }

    const points = teacherLessonNotes.split("\n\n").filter(p => p.trim());
    
    const finalQuestions: AssessmentQuestion[] = teacherCustomQuestions.length > 0
      ? teacherCustomQuestions
      : [
          {
            question: `Which fundamental aspect is highlighted under this custom lesson topic of "${teacherLessonTopic}"?`,
            options: ["Strategic integration", "Secondary validation rules", "Unverified random processes", "Complete bypass metrics"],
          }
        ];

    const targetLessonId = teacherSelectedMode === "update" && teacherSelectedLessonId
      ? teacherSelectedLessonId
      : `custom-less-${Date.now()}`;

    const courseCode =
      teacherLessonTrack === "bible"
        ? "THEO/DIV/BIBLE"
        : teacherLessonTrack === "computer"
        ? "COMP/ICT/26"
        : teacherLessonTrack === "professional"
        ? "PRO/ENT/26"
        : teacherLessonTrack === "innovation"
        ? "INN/RES/26"
        : teacherLessonTrack === "publishing"
        ? "PUB/EDT/26"
        : "LEAD/STRAT/GOV";

    const customLesson = {
      id: targetLessonId,
      topic: teacherLessonTopic,
      slogan: teacherLessonSlogan || "Official Teacher Contributed Topic",
      courseCode,
      category: teacherLessonTrack,
      points: points.length > 5 ? points.slice(0, 5) : points,
      selfAssessment: finalQuestions,
      lectures: [
        {
          title: "Introduction",
          content: teacherLessonNotes
        }
      ]
    };

    const storedStr = localStorage.getItem("ZION_CUSTOM_TEACHER_LESSONS") || "[]";
    let storedList: any[] = [];
    try { storedList = JSON.parse(storedStr); } catch (_) {}

    if (teacherSelectedMode === "update") {
      const idx = storedList.findIndex(x => x.id === targetLessonId);
      if (idx > -1) {
        storedList[idx] = customLesson;
      } else {
        storedList.push(customLesson);
      }
    } else {
      storedList.push(customLesson);
    }

    localStorage.setItem("ZION_CUSTOM_TEACHER_LESSONS", JSON.stringify(storedList));
    
    setAiNotice({
      type: "ok",
      text: `Published "${teacherLessonTopic}" to the ${teacherLessonTrack.toUpperCase()} syllabus.`
    });
    
    setTeacherLessonTopic("");
    setTeacherLessonSlogan("");
    setTeacherLessonNotes("");
    setTeacherCustomQuestions([]);
    setTeacherDraftAnswerKeys({});
    setTeacherSelectedLessonId("");
    setTeacherSelectedMode("create");
    
    window.dispatchEvent(new Event("storage"));
  };

  // Sync state intervals for portal heads & library payment
  useEffect(() => {
    const handleSync = () => {
      setHeadStudent(localStorage.getItem("ZION_PORTAL_HEAD_STUDENT") || "Dr. Catherine Nekesa");
      setHeadTeacher(localStorage.getItem("ZION_PORTAL_HEAD_TEACHER") || "Prof. Edwin Muliro");
      setHeadFinance(localStorage.getItem("ZION_PORTAL_HEAD_FINANCE") || "Rev. Silas Wafula");
      setHeadCertificate(localStorage.getItem("ZION_PORTAL_HEAD_CERTIFICATE") || "Rev. Andrew Welime");
      setHeadLibrary(localStorage.getItem("ZION_PORTAL_HEAD_LIBRARY") || "Pastor Kelvin Opara");
      
      const libPaid = localStorage.getItem("WAFULA_LIBRARY_PAID") === "true";
      if (libPaid !== isLibraryPaid) {
        setIsLibraryPaid(libPaid);
      }
    };
    const interval = setInterval(handleSync, 1200);
    return () => clearInterval(interval);
  }, [isLibraryPaid]);

  // Lesson states
  const [activeSchool, setActiveSchool] = useState<"all" | "leadership" | "computer" | "bible" | "professional" | "innovation" | "publishing" | "academics">(() => {
    if (initialSchool) return initialSchool;
    const saved = localStorage.getItem("WAFULA_ACTIVE_SCHOOL");
    if (
      saved === "all" ||
      saved === "leadership" ||
      saved === "computer" ||
      saved === "bible" ||
      saved === "professional" ||
      saved === "innovation" ||
      saved === "publishing" ||
      saved === "academics"
    ) {
      return saved;
    }
    return "leadership";
  });

  useEffect(() => {
    if (!initialSchool) return;
    setActiveSchool(initialSchool);
    localStorage.setItem("WAFULA_ACTIVE_SCHOOL", initialSchool);
    if (initialSchool === "academics") {
      setActivePortal("academics");
    } else if (initialSchool === "bible") {
      setActivePortal("student");
      setBibleSubView("seminary");
    } else {
      setActivePortal("student");
    }
  }, [initialSchool]);

  const activeLessonsList = (() => {
    let customLessons: Lesson[] = [];
    try {
      customLessons = JSON.parse(localStorage.getItem("ZION_CUSTOM_TEACHER_LESSONS") || "[]");
    } catch (_) {}

    let base: Lesson[] = [];
    if (activeSchool === "all") {
      base = [
        ...PREBUILT_LESSONS,
        ...COMPUTER_LESSONS,
        ...BIBLE_LESSONS,
        ...PROFESSIONAL_LESSONS,
        ...INNOVATION_LESSONS,
        ...PUBLISHING_LESSONS,
      ];
    } else if (activeSchool === "computer") {
      base = [...COMPUTER_LESSONS];
    } else if (activeSchool === "bible") {
      base = [...BIBLE_LESSONS];
    } else if (activeSchool === "professional") {
      base = [...PROFESSIONAL_LESSONS];
    } else if (activeSchool === "innovation") {
      base = [...INNOVATION_LESSONS];
    } else if (activeSchool === "publishing") {
      base = [...PUBLISHING_LESSONS];
    } else if (activeSchool === "academics") {
      base = [...PREBUILT_LESSONS, ...COMPUTER_LESSONS];
    } else {
      base = [...PREBUILT_LESSONS];
    }

    const filteredCustom = customLessons.filter((cl: any) =>
      activeSchool === "all" || cl.category === activeSchool
    );

    const updatedCombined = base.map((bLesson) => {
      const customized = filteredCustom.find((cl) => cl.id === bLesson.id);
      return customized ? customized : bLesson;
    });

    filteredCustom.forEach((cl: any) => {
      if (!updatedCombined.some((item) => item.id === cl.id)) {
        updatedCombined.push(cl);
      }
    });

    return updatedCombined;
  })();

  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  
  // Custom states for 10-Question quiz generator & congratulations modal
  const [showCongratsModal, setShowCongratsModal] = useState(false);
  const [congratsScore, setCongratsScore] = useState(0);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  
  // Custom topic builder
  const [customTopic, setCustomTopic] = useState("");
  const [isGeneratingCustom, setIsGeneratingCustom] = useState(false);
  const [isGeneratingIllustration, setIsGeneratingIllustration] = useState(false);

  // Detailed AI study notes generator states
  const [detailedStudyNotes, setDetailedStudyNotes] = useState<string | null>(null);
  const [isGeneratingNotes, setIsGeneratingNotes] = useState(false);

  // Section-specific notes generator states
  const [generatingSectionKey, setGeneratingSectionKey] = useState<string | null>(null);
  const [generatedSectionNotes, setGeneratedSectionNotes] = useState<Record<string, string>>({});

  // General AI Teacher / Help Box
  const [aiTeacherQuestion, setAiTeacherQuestion] = useState("");
  const [aiTeacherAnswer, setAiTeacherAnswer] = useState("");
  const [isAskingAi, setIsAskingAi] = useState(false);

  // Multi-question assessment state (Server-graded, timing enforced)
  const [studentAnswers, setStudentAnswers] = useState<{ [key: number]: number }>({});
  const [showAssessment, setShowAssessment] = useState(false);
  const [examAttemptId, setExamAttemptId] = useState<string | null>(null);
  const [examSecondsLeft, setExamSecondsLeft] = useState<number | null>(null);
  const [isStartingExam, setIsStartingExam] = useState(false);
  const [isSubmittingExam, setIsSubmittingExam] = useState(false);
  const [assessmentResult, setAssessmentResult] = useState<{
    score: number;
    passed: boolean;
    gradedFeedbackString: string;
    correctCount?: number;
    totalQuestions?: number;
    resultsReleased?: boolean;
    breakdown?: Record<number, { selectedIndex: number; correctIndex: number; isCorrect: boolean; explanation?: string }>;
  } | null>(null);

  useEffect(() => {
    if (!showAssessment || assessmentResult !== null || examSecondsLeft === null) return;
    if (examSecondsLeft <= 0) return;
    const timer = setInterval(() => {
      setExamSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [showAssessment, assessmentResult, examSecondsLeft]);

  // Course Enrolment form states (Continuing / Repeat Enrolment Form)
  const [showEnrolmentModal, setShowEnrolmentModal] = useState(false);
  const [enrolmentType, setEnrolmentType] = useState<"new" | "continuing" | "repeat">("continuing");
  const [enrolmentStudentName, setEnrolmentStudentName] = useState("");
  const [enrolmentAdmNo, setEnrolmentAdmNo] = useState("");
  const [enrolmentPhone, setEnrolmentPhone] = useState("");
  const [enrolmentEmail, setEnrolmentEmail] = useState("");
  const [enrolmentSelectedCourseId, setEnrolmentSelectedCourseId] = useState("");
  const [enrolmentMpesaCode, setEnrolmentMpesaCode] = useState("");
  const [isSubmittingEnrolment, setIsSubmittingEnrolment] = useState(false);
  const [enrolmentList, setEnrolmentList] = useState<any[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("ZION_ENROLMENTS") || "[]");
    } catch {
      return [];
    }
  });
  const [showStudentIdModal, setShowStudentIdModal] = useState(false);
  const [showFeeStatementModal, setShowFeeStatementModal] = useState(false);
  const [showSupportDesk, setShowSupportDesk] = useState(false);
  const [supportTarget, setSupportTarget] = useState<"Academic Tutor" | "Finance Office" | "Registrar">("Academic Tutor");
  const [supportSubject, setSupportSubject] = useState("");
  const [supportBody, setSupportBody] = useState("");
  const [supportTickets, setSupportTickets] = useState<Array<{ id: string; target: string; subject: string; body: string; status: string; createdAt: string }>>(() => {
    try {
      return JSON.parse(localStorage.getItem("ZION_STUDENT_SUPPORT_TICKETS") || "[]");
    } catch {
      return [];
    }
  });

  const [instructorClasses, setInstructorClasses] = useState<any[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("ZION_INSTRUCTOR_CLASSES") || "[]");
    } catch {
      return [];
    }
  });
  const [newClassTitle, setNewClassTitle] = useState("");
  const [newClassMeetUrl, setNewClassMeetUrl] = useState("");
  const [newClassDate, setNewClassDate] = useState("");
  const [newClassDesc, setNewClassDesc] = useState("");
  const [calendarCourseFilter, setCalendarCourseFilter] = useState("all");
  const handleLibraryRegister = () => {
    const cleanedPhone = libraryPhone.replace(/\s+/g, "");
    if (!cleanedPhone || cleanedPhone.length < 9) {
      setLibraryNotice({
        type: "err",
        text: "Please enter a valid Safaricom or Airtel mobile number (e.g. 0712345678)."
      });
      return;
    }
    setLibraryNotice(null);
    setIsProcessingLibraryPayment(true);
    setTimeout(() => {
      setIsProcessingLibraryPayment(false);
      localStorage.setItem("WAFULA_LIBRARY_PAID", "true");
      setIsLibraryPaid(true);
      
      const currentEntries = JSON.parse(localStorage.getItem("ZION_LIBRARY_FEE_ENTRIES") || "[]");
      currentEntries.push({
        id: `lib-tx-${Date.now()}`,
        studentName: currentUser?.name || "Diligent Reader",
        studentPhone: cleanedPhone,
        amount: 250,
        date: new Date().toLocaleString()
      });
      localStorage.setItem("ZION_LIBRARY_FEE_ENTRIES", JSON.stringify(currentEntries));

      const okText = "Payment approved. KES 250 library matriculation fee cleared and classroom library manuals are now unlocked.";
      setSuccessMessage(okText);
      setAiNotice({ type: "ok", text: okText });
    }, 1200);
  };

  // Certificate rules
  const [isCertificatePaid, setIsCertificatePaid] = useState<boolean>(() => {
    return localStorage.getItem("WAFULA_LS_CERT_PAID") === "true";
  });
  const [certStatus, setCertStatus] = useState<"none" | "pending" | "approved">(() => {
    const userMail = currentUser?.email || "guest@wafula.com";
    const status = localStorage.getItem(`WAFULA_CERT_STATUS_${userMail}`);
    if (status === "approved" || status === "pending") return status;
    return "none";
  });
  const [certificateFee, setCertificateFee] = useState<number>(() => {
    const fee = localStorage.getItem("WAFULA_CERT_FEE");
    return fee ? parseInt(fee, 10) : 750; // default 750 KES
  });
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showComplianceModal, setShowComplianceModal] = useState<"terms" | "privacy" | "accreditation" | null>(null);
  const [checkoutPhone, setCheckoutPhone] = useState("");
  const [isPaying, setIsPaying] = useState(false);
  const [showCertificateView, setShowCertificateView] = useState(false);

  // Categorized Library & Batch Uploader states
  const [pendingBooks, setPendingBooks] = useState<Array<{
    tempId: string;
    title: string;
    author: string;
    category: 'Leadership' | 'Technology' | 'Fiction' | 'Non-Fiction' | 'Business' | 'Self-Help' | 'Education' | 'Health' | 'Science' | 'Religion';
    description: string;
    fileName: string;
    fileSize: string;
    pages: number;
    pdfDataUrl?: string;
  }>>([]);
  const [librarySearch, setLibrarySearch] = useState("");
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [activeReadingBook, setActiveReadingBook] = useState<Book | null>(null);

  // Helper to add simulated academic reference books
  const handleSimulateBatchBooks = () => {
    const samples = [
      {
        tempId: `temp_sim_${Date.now()}_1`,
        title: "Dignified Statesmanship: Principles & Practice",
        author: "Kelvin Opara Wafula",
        category: "Leadership" as const,
        description: "A definitive guide to public service governance, accountability, and ethically centered constitutional administration models in Bungoma County.",
        fileName: "dignified_statesmanship.pdf",
        fileSize: "6.4MB",
        pages: 320
      },
      {
        tempId: `temp_sim_${Date.now()}_2`,
        title: "Compilers, Algorithms, & Sandboxed Interpreters",
        author: "Prof. Edwin Muliro",
        category: "Technology" as const,
        description: "An intensive academic text exploring parsers, byte compiling, and direct secure containerized process execution in high-concurrency Node.js and TypeScript ecosystems.",
        fileName: "compiler_and_interpreters.pdf",
        fileSize: "12.8MB",
        pages: 450
      },
      {
        tempId: `temp_sim_${Date.now()}_3`,
        title: "Rural Informatics & Decentralized Networks",
        author: "Dr. Catherine Nekesa",
        category: "Technology" as const,
        description: "Reviewing low-latency local Wi-Fi hotspots, solar telemetry routers, and mobile money ledger integrations across Bungoma agricultural sectors.",
        fileName: "rural_informatics.pdf",
        fileSize: "4.9MB",
        pages: 180
      }
    ];
    setPendingBooks(prev => [...prev, ...samples]);
    setSuccessMessage("Added 3 highly academic reference books to your pending upload queue! You can now verify and publish them.");
  };

  const handleMultipleFilesSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const filesArray = Array.from(e.target.files);
    
    const newItems = filesArray.map((rawFile, index) => {
      const file = rawFile as File;
      // Determine default category based on filename or activeSchool
      let defaultCat: 'Leadership' | 'Technology' = "Leadership";
      if (activeSchool === "computer" || file.name.toLowerCase().includes("code") || file.name.toLowerCase().includes("tech") || file.name.toLowerCase().includes("computer")) {
        defaultCat = "Technology";
      }

      // Format name nicely
      const cleanTitle = file.name
        .replace(/\.[^/.]+$/, "") // Remove extension
        .replace(/[_-]/g, " ")   // Replace underscores/dashes with spaces
        .replace(/\b\w/g, c => c.toUpperCase()); // Capitalize

      return {
        tempId: `temp_f_${Date.now()}_${index}`,
        title: cleanTitle,
        author: currentUser?.name || "Academic Contributor",
        category: defaultCat,
        description: `Reference textbook and syllabus companion artifact for the academic division. File format: ${file.name.split('.').pop()?.toUpperCase() || 'DOCUMENT'}.`,
        fileName: file.name,
        fileSize: (file.size / (1024 * 1024)).toFixed(1) + "MB",
        pages: Math.floor(Math.random() * 250) + 120
      };
    });

    setPendingBooks(prev => [...prev, ...newItems]);
    setSuccessMessage(`Successfully read ${filesArray.length} file metadata into your pending workspace! Adjust their titles or categories and click publish to save.`);
  };

  const handleRemovePendingBook = (tempId: string) => {
    setPendingBooks(prev => prev.filter(b => b.tempId !== tempId));
  };

  const handlePublishBatchBooks = () => {
    if (pendingBooks.length === 0) return;

    if (!onAddNewBookDoc) {
      setAiNotice({ type: "err", text: "Library publisher handler is unavailable. Refresh the page and retry." });
      return;
    }

    pendingBooks.forEach(b => {
      const liveBook: Book = {
        id: `book_upload_school_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: b.title.trim() || b.fileName,
        author: b.author.trim() || "Anonymous Lecturer",
        price: 0, // Reference books in school are free study materials!
        category: b.category,
        description: b.description,
        coverImage: b.category === "Leadership" ? schoolHeroImg : computerImg,
        fileSize: b.fileSize,
        pages: b.pages,
        publishedDate: new Date().toISOString().split("T")[0],
        isFeatured: false,
        status: "active",
        rating: 5,
        reviewsCount: 1,
        pdfUrl: "", // Free online reference text content
        content: `### SECTOR REPORT & REFERENCE SYLLABUS TEXT: ${b.title.toUpperCase()}
Authored by ${b.author} | Zion Digital Library division.

This textbook serves as an approved reference manual under Zion Digital excellence guidelines.

#### Chapter 1: Philosophical Grounding & Theoretical Frameworks
Every sustainable curriculum demands absolute systematic foundation. In the leadership context, this translates to servant-stewardship theory, civic accountability, and ethical institutional architecture. In the computing division, it stands upon solid computational runtimes, state storage bounds, and compiler grammar patterns.
Research in Western Kenya shows that localized informatics can transform county development speed if integrated in local governance and school curriculum.

#### Chapter 2: Detailed Practical Execution & Bungoma Guidelines
Implementing these constructs in live municipal scenarios is the ultimate pedagogical crucible.
1. Formulate clear governance benchmarks with strict compliance parameters.
2. Deploy low-latency offline systems that enable continuous workflow, independent of cellular signal fluctuations.
3. Establish robust training programs where expert scholars pass practical, job-ready skills directly to cohorts.

#### Chapter 3: Advanced Strategic Case Studies & Regional Ledger
- **Case 1**: Agricultural trade automation utilizing localized USSD and SMS data structures, connecting local growers with national trade channels in Kanduyi and Webuye.
- **Case 2**: Ethical public finance dashboards tracking regional support ledgers, securing complete transparency for community development disbursements.

#### Chapter 4: Self-Directed Study Review & Exercises
Prepare for your master certifications by reviewing the definitions of absolute statesmanship or compiler optimizations. Re-draft your technical architecture block diagrams periodically to cement your capability.`,
        allowPreview: true,
        previewDuration: 120,
        isSynced: true
      };

      onAddNewBookDoc(liveBook);
    });

    const count = pendingBooks.length;
    setPendingBooks([]);
    setSuccessMessage(`Success! Published ${count} reference books directly into the school's digital library catalog. Your classmates can now study them inside their workspace.`);
  };

  // Sync state on load or change
  useEffect(() => {
    if (currentUser) {
      setAdmissionName(currentUser.name);
      setAdmissionEmail(currentUser.email);
      setEnrolmentStudentName(currentUser.name);
      setEnrolmentEmail(currentUser.email);
    }
    const adminSetted = localStorage.getItem("WAFULA_CERT_FEE");
    if (adminSetted) {
      setCertificateFee(parseInt(adminSetted, 10));
    }
  }, [currentUser]);

  const handleDownloadCertificatePdf = (forcedScore?: number) => {
    const isComp = activeSchool === "computer";
    const isBible = activeSchool === "bible";
    const studentName = currentUser?.name || "The Academic Scholar";
    const studentEmail = currentUser?.email || "scholar@student.zion.ac.ke";
    const schoolName = isComp
      ? "Zion School of Computer Science & IT"
      : isBible
      ? "Zion School of Bible & Theology"
      : "Zion School of Leadership & Public Values";
    const courseTopic = isComp
      ? "School of Computer Science & IT Syllabus"
      : isBible
      ? "Bible School & Theological Ministry Syllabus"
      : "School of Leadership & Public Values Syllabus";
    
    const parsedScore = forcedScore !== undefined ? forcedScore : (assessmentResult?.score || 90);
    const dateStr = new Date().toISOString().split("T")[0];
    const dlId = `dl_${Date.now()}`;
    const ledgerHash = `${studentName.substring(0, 3).toUpperCase()}-94A3B8-${Date.now().toString().slice(-4)}`;

    const verifyUrl = `${window.location.origin}/?view=verify&certId=${dlId}`;

    // 1. Generate core PDF
    generateAccreditedCertificatePdf({
      studentName,
      studentEmail,
      schoolName,
      courseTopic,
      score: parsedScore,
      ledgerHash,
      date: dateStr,
      verificationUrl: verifyUrl
    });

    // 2. Register download event in system WAFULA_CERT_DOWNLOADS (local cache)
    let currentDls: any[] = [];
    try {
      currentDls = JSON.parse(localStorage.getItem("WAFULA_CERT_DOWNLOADS") || "[]");
    } catch (_) {}

    const newDl = {
      id: dlId,
      name: studentName,
      email: studentEmail,
      schoolName,
      courseTopic,
      score: parsedScore,
      ledgerHash,
      date: dateStr,
      downloadedAt: new Date().toISOString()
    };

    currentDls.push(newDl);
    localStorage.setItem("WAFULA_CERT_DOWNLOADS", JSON.stringify(currentDls));

    // 3. Sync download event with Firestore "certificate_downloads" in real time!
    try {
      if (auth.currentUser) {
        setDoc(doc(db, "certificate_downloads", newDl.id), {
          ...newDl,
          userId: auth.currentUser.uid,
        }).catch(e => console.warn("Firestore sync failed for certificate download logs:", e));
      }
    } catch (e) {
      console.warn("Firestore collection sync warning:", e);
    }
  };

  // Sync certificate status continuously against localStorage
  useEffect(() => {
    const userMail = currentUser?.email || "guest@wafula.com";
    const checkCertStatus = () => {
      const status = localStorage.getItem(`WAFULA_CERT_STATUS_${userMail}`);
      if (status) {
        setCertStatus(status as "none" | "pending" | "approved");
      } else {
        const legacyPaid = localStorage.getItem("WAFULA_LS_CERT_PAID") === "true";
        setCertStatus(legacyPaid ? "approved" : "none");
      }
    };
    checkCertStatus();
    const interval = setInterval(checkCertStatus, 3000);
    return () => clearInterval(interval);
  }, [currentUser]);

  // Handle Admission Proposal
  const handleAdmissionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!admissionName.trim() || !admissionEmail.trim()) {
      setAdmissionError("Please provide both your full scholar name and academic email address.");
      return;
    }
    setAdmissionError(null);
    setIsSubmittingAdmission(true);
    setTimeout(() => {
      localStorage.setItem("WAFULA_LS_ADMITTED", "true");
      setIsAdmitted(true);
      setIsSubmittingAdmission(false);
      onUnlockBadge("badge_3"); // Early Scholar badge
    }, 900);
  };

  // Handle Continuing / Repeat Course Enrolment Form 2 proposal
  const handleEnrolmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrolmentStudentName.trim() || !enrolmentPhone.trim() || !enrolmentSelectedCourseId) {
      setEnrolmentError("Please enter Student Name, Contact Phone, and select a Course track.");
      return;
    }

    const selectedCourse = [
      ...PREBUILT_LESSONS,
      ...COMPUTER_LESSONS,
      ...BIBLE_LESSONS,
      ...PROFESSIONAL_LESSONS,
      ...INNOVATION_LESSONS,
      ...PUBLISHING_LESSONS,
    ].find((c) => c.id === enrolmentSelectedCourseId);
    if (!selectedCourse) {
      setEnrolmentError("Selected academy course could not be located in the syllabus catalog.");
      return;
    }

    setEnrolmentError(null);
    setIsSubmittingEnrolment(true);

    const mpesa = enrolmentMpesaCode.trim().toUpperCase() || `MPESA-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const codePrefix = selectedCourse.courseCode?.split('/')[0] || "ZIO01";
    // Eg format: ZIO01/001/26
    const computedAdmNo = enrolmentAdmNo.trim() || `${codePrefix}/${String(Math.floor(Math.random() * 89) + 11).padStart(3, '0')}/26`;

    const newEnrolment = {
      id: `enrol_${Date.now()}`,
      userId: auth.currentUser?.uid || currentUser?.id || "",
      studentName: enrolmentStudentName,
      admNo: computedAdmNo,
      phone: enrolmentPhone,
      email: enrolmentEmail || currentUser?.email || "student@zion.ac.ke",
      courseId: enrolmentSelectedCourseId,
      courseTopic: selectedCourse.topic,
      courseCode: selectedCourse.courseCode || "ZIO01/001/26",
      courseFee: selectedCourse.courseFee || 2500,
      duration: selectedCourse.duration || "4 Months",
      enrolmentType,
      mpesaTransactionCode: mpesa,
      status: "pending",
      feeStatus: "unpaid",
      certificateIssued: false,
      enrolledAt: new Date().toISOString()
    };

    secureApiFetch("/api/enrollments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newEnrolment),
    }).catch(() => {});

    void saveSqlSchoolEnrollment({
      studentName: newEnrolment.studentName,
      schoolTrack: BIBLE_LESSONS.some((b) => b.id === selectedCourse.id) ? "Bible School" : "Leadership School",
      programTitle: newEnrolment.courseTopic,
      campus: "Bungoma Main Sanctuary Campus",
      status: "enrolled",
      progressPercent: 10,
      feeStatus: newEnrolment.feeStatus,
    });

    setTimeout(() => {
      const updatedList = [newEnrolment, ...enrolmentList];
      setEnrolmentList(updatedList);
      localStorage.setItem("ZION_ENROLMENTS", JSON.stringify(updatedList));

      // real-time Firestore synchronization
      try {
        if (auth.currentUser) {
          setDoc(doc(db, "enrollments", newEnrolment.id), newEnrolment)
            .catch(e => console.warn("Firebase collection sync issue:", e));
        }
      } catch (e) {
        console.warn("Firestore collection handler missing or blocked:", e);
      }

      setIsSubmittingEnrolment(false);
      setShowEnrolmentModal(false);
      
      // Reset some fields
      setEnrolmentPhone("");
      setEnrolmentMpesaCode("");

      setAiNotice({
        type: "ok",
        text: `Enrolment confirmed for "${selectedCourse.topic}" (${newEnrolment.courseCode}). Student Index: ${newEnrolment.admNo}, Fee: KES ${newEnrolment.courseFee.toLocaleString()}, Ref: ${newEnrolment.mpesaTransactionCode}.`
      });
    }, 1000);
  };

  const handleStartLesson = (lesson: Lesson) => {
    setSelectedLesson(lesson);
    setStudentAnswers({});
    setShowAssessment(false);
    setAssessmentResult(null);
    setDetailedStudyNotes(null);
  };

  // 1. AI Teacher - Master Course Topic & Assessments Generator (Full-Stack Powered)
  const handleGenerateCustom = async () => {
    if (!customTopic.trim()) return;
    if (!currentUser || currentUser.role === "guest") {
      setAiNotice({ type: "err", text: "Please sign in to generate AI courses and study notes." });
      onLogIn();
      return;
    }
    setIsGeneratingCustom(true);
    setAiNotice(null);
    setSelectedLesson(null);
    setStudentAnswers({});
    setShowAssessment(false);
    setAssessmentResult(null);
    setDetailedStudyNotes(null);

    const targetSchool = activeSchool === "academics" || activeSchool === "all" ? "leadership" : activeSchool;

    try {
      const data = await invokeGeminiAction("generate-class", "/api/school/generate-class", {
        topic: customTopic.trim(),
        schoolType: targetSchool
      });
      if (data.success && data.data) {
        const generated: Lesson = {
          id: "ai_class_" + Date.now(),
          topic: data.data.topic || customTopic.trim(),
          slogan: data.data.slogan || `Custom Topic: ${customTopic.trim()}`,
          intro: data.data.intro || "Introduction compiled successfully.",
          points: data.data.points || [],
          illustrationPrompt: data.data.illustrationPrompt || "",
          selfAssessment: data.data.selfAssessment || []
        };

        setSelectedLesson(generated);
        onUnlockBadge("badge_3");
        setAiNotice({ type: "ok", text: `Generated course "${generated.topic}" using Gemini Hydrogen 4.` });

        // trigger companion photo generation in background matching the prompt!
        if (generated.illustrationPrompt) {
          setIsGeneratingIllustration(true);
          try {
            const imgData = await invokeGeminiAction("generate-image", "/api/ai/generate-image", {
              prompt: generated.illustrationPrompt,
              aspectRatio: "16:9",
              hdMode: false
            });
            if (imgData.success && imgData.imageUrl) {
              setSelectedLesson(prev => {
                if (prev && prev.id === generated.id) {
                  return { ...prev, imageUrl: imgData.imageUrl };
                }
                return prev;
              });
            }
          } catch (err) {
            console.warn("Background illustration generation failed:", err);
          } finally {
            setIsGeneratingIllustration(false);
          }
        }
      } else {
        setAiNotice({ type: "err", text: data?.error || "The AI Classroom service could not compile that topic. Please try again." });
      }
    } catch (e: any) {
      console.error(e);
      setAiNotice({ type: "err", text: e?.message || "Error contacting the school AI servers. Please verify your sign-in and connection." });
    } finally {
      setIsGeneratingCustom(false);
    }
  };

  // 1b. Detailed AI study notes generator and Markdown Parser
  const handleGenerateDetailedNotes = async () => {
    if (!selectedLesson) return;
    setIsGeneratingNotes(true);
    setAiNotice(null);
    setDetailedStudyNotes(null);

    try {
      const data = await invokeGeminiAction(
        "generate-notes",
        "/api/school/generate-notes",
        {
          topic: selectedLesson.topic,
          schoolType: activeSchool
        },
        {
          saveHistory: true,
          historyTitle: `School Notes: ${selectedLesson.topic}`,
          historyCategory: "Zion Unified School",
        }
      );
      if (data.success && data.notes) {
        setDetailedStudyNotes(data.notes);
      } else {
        setAiNotice({ type: "err", text: data?.error || "Could not reach live AI notes generator; displaying offline summary." });
        setDetailedStudyNotes(`## OFFLINE STUDY NOTES: ${selectedLesson.topic.toUpperCase()}\n\nUnable to reach live AI servers. Core overview: ${selectedLesson.intro}`);
      }
    } catch (err: any) {
      console.warn("Notes generation net error:", err);
      setAiNotice({ type: "err", text: err?.message || "Network error contacting school AI notes generator." });
      setDetailedStudyNotes(`## OFFLINE STUDY NOTES: ${selectedLesson.topic.toUpperCase()}\n\nUnable to reach live school AI servers. Core overview: ${selectedLesson.intro}`);
    } finally {
      setIsGeneratingNotes(false);
    }
  };

  const handleGenerateSectionNotes = async (pt: string, idx: number) => {
    if (!selectedLesson) return;
    const sectionKey = `${selectedLesson.id}_${idx}`;
    setGeneratingSectionKey(sectionKey);
    setAiNotice(null);

    const sectionTitle = pt.split(":")[0];
    const sectionBrief = pt.split(":").slice(1).join(":") || pt;

    try {
      const data = await invokeGeminiAction("generate-section-notes", "/api/school/generate-section-notes", {
        topic: selectedLesson.topic,
        sectionTitle,
        sectionBrief,
        schoolType: activeSchool,
        sectionIndex: idx + 1
      });
      if (data.success && data.notes) {
        setGeneratedSectionNotes(prev => ({
          ...prev,
          [sectionKey]: data.notes
        }));
      } else {
        setAiNotice({ type: "err", text: data?.error || "Live section notes failed; showing offline study guide." });
        setGeneratedSectionNotes(prev => ({
          ...prev,
          [sectionKey]: `### Offline Study Guide: ${sectionTitle}\n\nFocus on: ${sectionBrief}`
        }));
      }
    } catch (err: any) {
      console.warn("Section notes generation network error:", err);
      setAiNotice({ type: "err", text: err?.message || "Connection error while generating section notes." });
      setGeneratedSectionNotes(prev => ({
        ...prev,
        [sectionKey]: `### Offline Study Guide: ${sectionTitle}\n\nCore summary: ${sectionBrief}`
      }));
    } finally {
      setGeneratingSectionKey(null);
    }
  };

  const parseMarkdownToReact = (markdown: string) => {
    const lines = markdown.split("\n");
    return lines.map((line, index) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("## ")) {
        return (
          <h2 key={index} className="text-sm font-extrabold text-stone-900 dark:text-stone-100 mt-5 mb-2.5 font-display uppercase tracking-tight flex items-center border-b border-stone-200 dark:border-stone-800 pb-1.5">
            {trimmed.replace("## ", "")}
          </h2>
        );
      }
      if (trimmed.startsWith("### ")) {
        return (
          <h3 key={index} className="text-xs font-bold text-stone-800 dark:text-stone-200 mt-4 mb-2 uppercase tracking-wide">
            {trimmed.replace("### ", "")}
          </h3>
        );
      }
      if (trimmed.startsWith("- ")) {
        return (
          <li key={index} className="ml-5 list-disc text-stone-700 dark:text-stone-300 mb-1 leading-relaxed pl-1 select-text">
            {trimmed.replace("- ", "")}
          </li>
        );
      }
      if (trimmed.startsWith("* ")) {
        return (
          <li key={index} className="ml-5 list-disc text-stone-700 dark:text-slate-300 mb-1 leading-relaxed pl-1 select-text">
            {trimmed.replace("* ", "")}
          </li>
        );
      }
      if (trimmed.startsWith("1. ") || trimmed.startsWith("2. ") || trimmed.startsWith("3. ") || trimmed.startsWith("4. ") || trimmed.startsWith("5. ") || trimmed.startsWith("6. ") || trimmed.startsWith("7. ") || trimmed.startsWith("8. ") || trimmed.startsWith("9. ")) {
        return (
          <div key={index} className="ml-4 text-stone-700 dark:text-slate-300 mb-1.5 leading-relaxed pl-1 font-sans select-text">
            <strong>{trimmed.substring(0, 3)}</strong>{trimmed.substring(3)}
          </div>
        );
      }
      if (trimmed === "") {
        return <div key={index} className="h-2" />;
      }
      return (
        <p key={index} className="text-stone-700 dark:text-slate-300 mb-2 leading-relaxed text-xs pl-1 select-text">
          {trimmed}
        </p>
      );
    });
  };

  // 2. AI General Help Resolver
  const handleAskQuestion = async () => {
    if (!aiTeacherQuestion.trim()) return;
    if (!currentUser || currentUser.role === "guest") {
      setAiNotice({ type: "err", text: "Please sign in to ask the AI Problem Solver." });
      onLogIn();
      return;
    }
    setIsAskingAi(true);
    setAiNotice(null);
    setAiTeacherAnswer("");

    try {
      const data = await invokeGeminiAction(
        "assistant",
        "/api/ai/assistant",
        {
          prompt: aiTeacherQuestion,
          category: "Problem Solver"
        },
        {
          saveHistory: true,
          historyTitle: `School Q&A: ${aiTeacherQuestion.slice(0, 60)}`,
          historyCategory: "Zion Unified School",
        }
      );
      if (data.success && data.text) {
        setAiTeacherAnswer(data.text);
      } else {
        setAiNotice({ type: "err", text: data?.error || "AI Problem Solver did not return a response. Please try again." });
      }
    } catch (e: any) {
      console.error(e);
      setAiNotice({ type: "err", text: e?.message || "Unable to reach the AI Problem Solver right now." });
    } finally {
      setIsAskingAi(false);
    }
  };

  // 3. Server-verified Exam Attempt Start & Grading Submission
  const handleBeginAssessment = async () => {
    if (!selectedLesson) return;
    setStudentAnswers({});
    setAssessmentResult(null);
    setExamAttemptId(null);
    setExamSecondsLeft(null);
    setIsStartingExam(true);
    try {
      const res = await secureApiFetch(`/api/exams/${encodeURIComponent(selectedLesson.id)}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ examTitle: selectedLesson.topic }),
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data.attemptId) setExamAttemptId(data.attemptId);
        if (data.expiresAt) {
          const secs = Math.max(60, Math.round((new Date(data.expiresAt).getTime() - Date.now()) / 1000));
          setExamSecondsLeft(secs);
        }
        if (Array.isArray(data.questions) && data.questions.length > 0) {
          setSelectedLesson((prev) =>
            prev
              ? {
                  ...prev,
                  selfAssessment: data.questions.map((q: any) => ({
                    question: q.question,
                    options: q.options || [],
                  })),
                }
              : prev
          );
        }
      }
    } catch {
      // Allow starting offline/custom topic assessment cleanly
    } finally {
      setIsStartingExam(false);
      setShowAssessment(true);
    }
  };

  const handleSubmitAssessment = async () => {
    if (!selectedLesson || isSubmittingExam) return;
    if (!currentUser) {
      onLogIn();
      return;
    }

    setIsSubmittingExam(true);
    try {
      const res = await secureApiFetch(`/api/exams/${encodeURIComponent(selectedLesson.id)}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId: examAttemptId,
          answers: studentAnswers,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setAiNotice({
          type: "err",
          text: data?.error || "Could not verify exam submission on server. Please sign in and retry."
        });
        return;
      }

      const scorePct = typeof data.score === "number" ? data.score : 0;
      const passed = Boolean(data.passed);
      const totalQ = typeof data.totalQuestions === "number" ? data.totalQuestions : selectedLesson.selfAssessment.length;
      const correctCount = typeof data.correctCount === "number" ? data.correctCount : Math.round((scorePct / 100) * totalQ);
      const breakdownMap: Record<number, { selectedIndex: number; correctIndex: number; isCorrect: boolean; explanation?: string }> = {};
      if (Array.isArray(data.breakdown)) {
        data.breakdown.forEach((entry: any, idx: number) => {
          const qIndex = typeof entry.questionIndex === "number" ? entry.questionIndex : idx;
          breakdownMap[qIndex] = {
            selectedIndex: entry.selectedIndex,
            correctIndex: entry.correctIndex,
            isCorrect: Boolean(entry.isCorrect),
            explanation: entry.explanation,
          };
        });
      }

      const userMail = currentUser.email;
      const gradesKey = `WAFULA_STUDENT_GRADES_${userMail}`;
      const existingGradesStr = localStorage.getItem(gradesKey);
      let grades: Record<string, { lessonId: string; topic: string; score: number; passed: boolean; completed: boolean; completedAt: string }> = {};
      if (existingGradesStr) {
        try {
          grades = JSON.parse(existingGradesStr);
        } catch (_) {}
      }
      grades[selectedLesson.id] = {
        lessonId: selectedLesson.id,
        topic: selectedLesson.topic,
        score: scorePct,
        passed,
        completed: true,
        completedAt: new Date().toISOString(),
      };
      localStorage.setItem(gradesKey, JSON.stringify(grades));

      if (passed) {
        onUnlockBadge("badge_3");
      }

      setCongratsScore(scorePct);
      setShowCongratsModal(true);

      setAssessmentResult({
        score: scorePct,
        passed,
        correctCount,
        totalQuestions: totalQ,
        resultsReleased: Boolean(data.resultsReleased),
        breakdown: breakdownMap,
        gradedFeedbackString: passed
          ? `Outstanding Success! Verified server score: ${scorePct}% (${correctCount}/${totalQ}). You have passed Zion Digital academic standards and may request your accredited Graduate Diploma.`
          : `Verified score: ${scorePct}% (${correctCount}/${totalQ}). Zion Digital mandates a minimum of 80% to pass. Review the course syllabus and re-attempt.`
      });
    } catch {
      setAiNotice({
        type: "err",
        text: "Unable to reach the exam grading server. Please check your connection and retry."
      });
    } finally {
      setIsSubmittingExam(false);
    }
  };

  // AI-Powered Quiz Generator (Creates dense 10-Question Master Assessment)
  const handleGenerateQuiz10 = async () => {
    if (!selectedLesson) return;
    setIsGeneratingQuiz(true);
    setAiNotice(null);
    setStudentAnswers({});
    setAssessmentResult(null);

    try {
      const data = await invokeGeminiAction("generate-quiz", "/api/school/generate-quiz", {
        topic: selectedLesson.topic,
        notes: JSON.stringify(selectedLesson.points)
      });
      if (data.success && data.questions) {
        setSelectedLesson(prev => {
          if (prev) {
            return {
              ...prev,
              selfAssessment: data.questions
            };
          }
          return prev;
        });
        setShowAssessment(true);
        setAiNotice({ type: "ok", text: `AI Examiner loaded ${data.questions.length} assessment questions for ${selectedLesson.topic}.` });
      } else {
        setAiNotice({ type: "err", text: data?.error || "Could not generate 10-question AI quiz right now." });
      }
    } catch (e: any) {
      console.warn("AI generation offline or connection failed:", e);
      setAiNotice({ type: "err", text: e?.message || "Connection failed while generating AI exam." });
    } finally {
      setIsGeneratingQuiz(false);
    }
  };
  const handleCertPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = checkoutPhone.replace(/\s+/g, "");
    if (!cleaned || cleaned.length < 9) {
      setCertPaymentError("Please enter a valid Safaricom or Airtel mobile number (e.g. 0712345678).");
      return;
    }
    setCertPaymentError(null);
    setIsPaying(true);
    setTimeout(() => {
      const userMail = currentUser?.email || "guest@wafula.com";
      localStorage.setItem(`WAFULA_CERT_STATUS_${userMail}`, "pending");
      localStorage.setItem("WAFULA_LS_CERT_PAID", "true"); // backup
      
      setCertStatus("pending");
      setIsCertificatePaid(true);
      setIsPaying(false);
      setShowPaymentModal(false);

      const resolvedSchoolName =
        activeSchool === "computer"
          ? "Zion School of Computer Science & IT"
          : activeSchool === "bible"
          ? "Zion School of Bible & Theology"
          : "Zion School of Leadership & Public Values";

      // Save to global admin-approver table
      const queue = JSON.parse(localStorage.getItem("WAFULA_CERT_REQUESTS") || "[]");
      const exists = queue.some((r: any) => r.email === userMail);
      if (!exists) {
        queue.push({
          id: "req_" + Date.now(),
          name: currentUser?.name || "Admitted Student",
          email: userMail,
          schoolName: resolvedSchoolName,
          date: new Date().toISOString().split("T")[0],
          status: "pending"
        });
        localStorage.setItem("WAFULA_CERT_REQUESTS", JSON.stringify(queue));
      }

      setAiNotice({
        type: "ok",
        text: `Filing fee of KES ${certificateFee} authorized. Your official diploma request has been submitted to Chancellor Kelvin Opara Wafula's review ledger.`
      });
    }, 1200);
  };

  const handlePrintCertificate = () => {
    window.print();
  };

  // UN-ADMITTED WELCOME VIEW
  if (!isAdmitted) {
    return (
      <div id="school_admissions_portal" className="mx-auto max-w-4xl px-4 py-12">
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col md:flex-row transition-colors">
          
          {/* Cover Logo & Info Panel */}
          <div className="bg-[#0B254D] text-white p-8 md:w-1/2 flex flex-col justify-between text-left relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-[#123A78] via-[#0B254D] to-[#071936] opacity-95" />
            
            <div className="relative z-10 space-y-6">
              <div className="flex flex-col sm:flex-row items-center gap-4 mb-2">
                <img 
                  src={zionLogo}
                  alt="Zion Digital Seal" 
                  className="h-24 w-24 object-contain rounded-full border-2 border-[#F5B82E] shadow-md bg-[#FAF8F4] p-1" 
                />
                <div className="text-center sm:text-left">
                  <span className="text-[10px] font-mono tracking-widest text-[#F5B82E] uppercase block font-bold">OFFICIAL ACADEMY SEAL</span>
                  <span className="text-xs font-serif italic text-blue-100">Established in Covenant Integrity</span>
                </div>
              </div>

              <div className="flex items-center space-x-2 text-[#F5B82E] bg-white/10 w-fit px-3.5 py-1 rounded-full text-[10px] font-bold font-mono border border-[#F5B82E]/40">
                <GraduationCap className="h-4 w-4" />
                <span>ADMISSIONS ACTIVE FOR COHORT 2026</span>
              </div>
              <h2 className="font-display text-3xl font-black tracking-tight leading-tight">
                Zion Digital Leadership &amp; Bible School
              </h2>
              <p className="text-xs text-blue-100/90 leading-relaxed font-sans">
                A prestigious center modeled for absolute scholarly integrity and advanced digital skillsets. Serving with ethical standards to coordinate future statesmen and code engineers across developing cohorts.
              </p>
            </div>

            <div className="relative z-10 pt-10 border-t border-white/15 space-y-3">
              <div className="flex items-center space-x-2.5 text-xs text-blue-50">
                <CheckSquare className="h-4 w-4 text-[#F5B82E] shrink-0" />
                <span>Admissions: Global Executive &amp; Advanced IT</span>
              </div>
              <div className="flex items-center space-x-2.5 text-xs text-blue-50">
                <CheckSquare className="h-4 w-4 text-[#F5B82E] shrink-0" />
                <span>Infinite Detailed AI Curriculum Topics</span>
              </div>
              <div className="flex items-center space-x-2.5 text-xs text-blue-50">
                <CheckSquare className="h-4 w-4 text-[#F5B82E] shrink-0" />
                <span>Accredited Academic PDF Diplomas</span>
              </div>
            </div>
            
            <p className="relative z-10 text-[9px] text-blue-200/80 font-mono mt-8 uppercase tracking-wider">
              AUTHORIZED BY CHANCELLOR KELVIN OPARA WAFULA
            </p>
          </div>

          {/* Registration Admissions Panel */}
          <div className="p-8 md:w-1/2 flex flex-col justify-center text-left bg-slate-50 dark:bg-slate-900 transition-colors">
            <h3 className="text-xl font-black font-display text-[#0B254D] dark:text-white">
              Apply for Scholar Admission
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 mb-6">
              Establish your verified profile in our secure academy registry. Completing this step immediately unlocks all course syllabus tracks.
            </p>

            <form onSubmit={handleAdmissionSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono tracking-widest text-slate-500 dark:text-slate-400 font-bold block">
                  Graduate Scholar Name
                </label>
                <input 
                  type="text"
                  required
                  placeholder="e.g. Scholar Kelvin Wafula"
                  value={admissionName}
                  onChange={(e) => setAdmissionName(e.target.value)}
                  className="w-full text-xs p-3.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono tracking-widest text-slate-500 dark:text-slate-400 font-bold block">
                  Academic Email Address
                </label>
                <input 
                  type="email"
                  required
                  placeholder="scholar@domain.edu"
                  value={admissionEmail}
                  onChange={(e) => setAdmissionEmail(e.target.value)}
                  className="w-full text-xs p-3.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono tracking-widest text-slate-500 dark:text-slate-400 font-bold block">
                  Security Passkey code
                </label>
                <input 
                  type="password"
                  required
                  placeholder="••••••••"
                  value={admissionPassword}
                  onChange={(e) => setAdmissionPassword(e.target.value)}
                  className="w-full text-xs p-3.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono tracking-widest text-slate-500 dark:text-slate-400 block font-bold">
                  Socio-Academic Alignment
                </label>
                <select
                  value={admissionCountry}
                  onChange={(e) => setAdmissionCountry(e.target.value)}
                  className="w-full text-xs p-3.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl focus:outline-none text-slate-900 dark:text-slate-100 cursor-pointer"
                >
                  <option value="Kenya">Kenya Alignment (East Africa)</option>
                  <option value="Nigeria">Nigeria Alignment (West Africa)</option>
                  <option value="South Africa">South Africa Alignment</option>
                  <option value="Uganda">Uganda Alignment</option>
                  <option value="United States">International Alignment</option>
                </select>
              </div>

              {admissionError && (
                <div className="rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-800 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:text-rose-200">
                  {admissionError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmittingAdmission}
                className="w-full py-3 bg-[#155EEF] hover:bg-[#0B254D] text-white font-bold text-xs rounded-xl tracking-wider uppercase transition cursor-pointer disabled:opacity-50 mt-4 shadow-md flex items-center justify-center space-x-2"
              >
                {isSubmittingAdmission ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Verifying Admissions Registry...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    <span>Register Scholar Profile</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // ACCREDITED CERTIFICATE DOWNLOAD VIEW (FULL SCREEN PRINTER ELEMENT)
  if (showCertificateView && certStatus === "approved") {
    const isComp = activeSchool === "computer";
    const isBible = activeSchool === "bible";
    return (
      <div className="fixed inset-0 z-50 bg-stone-900 text-stone-950 flex flex-col overflow-y-auto p-4 sm:p-8 select-none font-sans print:bg-white print:p-0">
        
        {/* Certificate Actions Bar */}
        <div className="max-w-4xl w-full mx-auto bg-stone-800/90 dark:bg-stone-950/70 border border-stone-700/50 p-4 rounded-xl mb-6 flex flex-wrap justify-between items-center gap-3 print:hidden">
          <div className="flex items-center space-x-2.5">
            <GraduationCap className="h-5 w-5 text-amber-500" />
            <span className="text-white font-semibold text-xs uppercase tracking-wider">Accredited Scholar Certificate</span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => handleDownloadCertificatePdf()}
              className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-black py-2 px-4 rounded-lg flex items-center space-x-1.5 transition cursor-pointer shadow-md select-none"
            >
              <Download className="h-4 w-4 text-amber-200" />
              <span>Download Direct PDF</span>
            </button>
            <button
              onClick={handlePrintCertificate}
              className="bg-stone-700 hover:bg-stone-600 text-white text-xs font-bold py-2 px-4 rounded-lg flex items-center space-x-1.5 transition cursor-pointer"
            >
              <Printer className="h-4 w-4 text-stone-300" />
              <span>Print Frame</span>
            </button>
            <button
              onClick={() => setShowCertificateView(false)}
              className="bg-stone-800 hover:bg-stone-700 text-white text-xs font-bold py-2 px-4 rounded-lg transition cursor-pointer border border-stone-700"
            >
              Back to Campus
            </button>
          </div>
        </div>

        {/* HIGH QUALITY PRINT-READY CERTIFICATE SHEETS */}
        <div className="max-w-4xl w-full mx-auto bg-white border-8 border-double border-amber-600 rounded-3xl p-6 sm:p-14 relative shadow-2xl text-stone-900 font-sans aspect-[1.414/1] flex flex-col justify-between overflow-hidden print:shadow-none print:border-amber-600 print:my-0">
          
          {/* Filigree Corner Accents */}
          <div className="absolute top-4 left-4 h-16 w-16 border-t-4 border-l-4 border-amber-600 rounded-tl-xl opacity-60" />
          <div className="absolute top-4 right-4 h-16 w-16 border-t-4 border-r-4 border-amber-600 rounded-tr-xl opacity-60" />
          <div className="absolute bottom-4 left-4 h-16 w-16 border-b-4 border-l-4 border-amber-600 rounded-bl-xl opacity-60" />
          <div className="absolute bottom-4 right-4 h-16 w-16 border-b-4 border-r-4 border-amber-600 rounded-br-xl opacity-60" />

          {/* Secure Background Seal */}
          <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none">
            <GraduationCap className="h-[400px] w-[400px] text-amber-700" />
          </div>

          {/* Header */}
          <div className="text-center space-y-2 relative z-10">
            <div className="flex justify-center mb-3">
              <img 
                src={zionLogo} 
                alt="Zion Digital Seal" 
                className="h-16 w-16 object-contain rounded-full border-2 border-amber-600 shadow-md bg-stone-950" 
                referrerPolicy="no-referrer"
              />
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-extrabold tracking-tight text-amber-950 uppercase">
              Zion Digital Leadership &amp; Bible School
            </h1>
            <p className="font-mono text-[9px] uppercase tracking-widest text-amber-800 font-bold">
              ESTABLISHED IN COVENANT EXCELLENCE &amp; SACRED STEWARDSHIP
            </p>
            <div className="h-[1.5px] bg-gradient-to-r from-transparent via-amber-600 to-transparent w-2/3 mx-auto mt-4" />
          </div>

          {/* Core Body */}
          <div className="text-center space-y-6 my-8 relative z-10">
            <p className="font-serif text-xs italic text-stone-600 uppercase tracking-wider">
              On Recommendation of the Academic Faculty &amp; Joint Board of Examiners, Confers Upon
            </p>
            
            <h2 className="font-serif text-3xl sm:text-4xl font-black text-amber-950 underline decoration-amber-600/35 uppercase tracking-tight py-1 italic">
              {currentUser?.name || "The Academic Scholar"}
            </h2>

            <p className="font-serif text-xs italic text-stone-600 max-w-2xl mx-auto leading-relaxed">
              This official Graduate Diploma representing outstanding competency and mastery in our advanced, AI-evaluated syllabus study topic of
            </p>

            <h3 className="font-mono text-sm sm:text-base font-extrabold text-stone-900 bg-stone-100 border border-stone-200 py-2.5 px-6 rounded-xl w-fit mx-auto shadow-xs uppercase tracking-wider inline-flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-600 shrink-0" />
              <span>
                {isComp
                  ? "School of Computer Science & IT Syllabus"
                  : isBible
                  ? "Bible School & Theological Ministry Syllabus"
                  : "School of Leadership & Public Values Syllabus"}
              </span>
            </h3>

            <p className="text-[10.5px] text-stone-500 max-w-xl mx-auto leading-normal select-none">
              With all rights, honors, and privileges thereunto appertaining. Satisfied study self-assessments, evaluated quizzes, and continuous learning modules verified automatically by the Zion Academy AI validation core.
            </p>
          </div>

          {/* Footer & Signatures Grid (4 columns) */}
          <div className="grid grid-cols-4 items-end pt-6 border-t border-stone-200 gap-4 relative z-10 text-xs">
            
            {/* Signature 1 */}
            <div className="text-center space-y-1">
              <div className="font-serif italic text-amber-950 font-bold text-sm tracking-wide select-none min-h-[25px] flex items-center justify-center border-b border-stone-300">
                Wafula_ai_Academic
              </div>
              <p className="text-[9px] text-stone-400 font-bold uppercase font-mono block">AI Director Core</p>
            </div>

            {/* Dynamic Verification QR Code Column */}
            <div className="flex flex-col items-center justify-center">
              <div className="bg-white p-1 border border-amber-600/35 rounded-lg flex flex-col items-center shadow-xs">
                {(() => {
                  const certId = `dl_${Date.now()}`;
                  const verifyUrl = `${window.location.origin}/?view=verify&certId=${certId}`;
                  const qrMatrix = QRCodeGenerator.generate(verifyUrl);
                  return (
                    <div className="grid gap-[1px]" style={{ gridTemplateColumns: `repeat(${qrMatrix.length}, minmax(0, 1fr))` }}>
                      {qrMatrix.map((row, rIdx) => 
                        row.map((col, cIdx) => (
                          <div 
                            key={`${rIdx}-${cIdx}`} 
                            className={`w-[1.8px] h-[1.8px] ${col ? 'bg-slate-900' : 'bg-white'}`}
                          />
                        ))
                      )}
                    </div>
                  );
                })()}
                <span className="text-[5.5px] font-mono font-bold text-amber-700 mt-0.5 uppercase tracking-tight">SCAN VERIFICATION</span>
              </div>
            </div>

            {/* Seal Graphic middle */}
            <div className="flex flex-col items-center justify-center relative -top-3">
              <div className="h-16 w-16 border-4 border-white shadow-lg rounded-full flex items-center justify-center overflow-hidden relative outline outline-2 outline-amber-700 bg-stone-950">
                <img 
                  src={zionLogo} 
                  alt="Zion Golden Stamp" 
                  className="h-full w-full object-contain" 
                  referrerPolicy="no-referrer"
                />
              </div>
              <span className="text-[7px] font-mono font-bold text-amber-700 mt-1">CLASS OF 2026</span>
            </div>

            {/* Signature 2 */}
            <div className="text-center space-y-1">
              <div className="font-serif italic text-stone-950 font-bold text-sm tracking-wide select-none min-h-[25px] flex items-baseline justify-center border-b border-stone-300 relative">
                <span className="relative z-10 text-amber-950 opacity-90 tracking-widest text-[#111] font-semibold italic text-base">Kelvin O. Wafula</span>
                <PenTool className="h-4 w-4 text-amber-500/30 absolute right-3 -top-2 shrink-0 pr-1" />
              </div>
              <p className="text-[9px] text-stone-400 font-bold uppercase font-mono block">Chancellor & Admin</p>
            </div>

          </div>

          {/* Micro-Citation */}
          <div className="text-center text-[7.5px] font-mono text-stone-400 mt-6 select-none flex justify-between px-2">
            <span>ISSUED AT BUNGOMA KENYA DIVISION GATEWAY</span>
            <span>VERIFICATION STATUS: ACCREDITED ACTIVE</span>
            <span>LEDGER-HASH: ${(currentUser?.name || "SCHOLAR").substring(0, 3).toUpperCase()}-94A3B8-${Date.now().toString().slice(-4)}</span>
          </div>

        </div>
      </div>
    );
  }

  // ADMITTED NORMAL VIEW (Two-Column Deep Navy & Royal Blue Academic Shell)
  const portalItems = [
    { id: "overview", label: "Dashboard", sub: "School overview", icon: LayoutDashboard },
    { id: "student", label: "Student Classroom", sub: headStudent, icon: GraduationCap },
    { id: "workspace", label: "Google Classroom & Meet", sub: "Classroom, Meet & Calendar", icon: Video },
    { id: "academics", label: "Academics (8-4-4 / CBC)", sub: "Marks & report cards", icon: ClipboardList },
    { id: "operations", label: "Campus Modules", sub: "Timetable, Homework & Transport", icon: Clock },
    ...(isAuthorizedTeacher
      ? [
          { id: "instructor-portal", label: "Instructor Portal", sub: "Assigned classes & Meet links", icon: Users },
          { id: "teacher", label: "Teacher Desk", sub: headTeacher, icon: Users }
        ]
      : []),
    ...(isUserAdminOrSeniorTeacher
      ? [
          { id: "financial", label: "Finance & Tuition", sub: headFinance, icon: DollarSign },
          { id: "certificate", label: "Certificates & Grades", sub: headCertificate, icon: Award },
        ]
      : []),
    { id: "aichat", label: "AI Chat & Live Voice", sub: "Gemini Hydrogen 4 Tutor", icon: Bot },
    { id: "performance", label: "Student Performance", sub: "Progress, grades & assignments", icon: Award },
    { id: "calendar", label: "Assignment Calendar", sub: "Due dates & Meet sessions", icon: Calendar },
    { id: "campus-3d", label: "3D Campus Tour", sub: "Interactive 3D Bungoma Hall", icon: Compass },
    { id: "library", label: "Reference Library", sub: headLibrary, icon: BookOpen },
  ];

  const userMailKey = currentUser?.email || "guest@wafula.com";
  let userGradesObj: Record<string, any> = {};
  try {
    userGradesObj = JSON.parse(localStorage.getItem(`WAFULA_STUDENT_GRADES_${userMailKey}`) || "{}");
  } catch {
    userGradesObj = {};
  }
  const passedCount = Object.values(userGradesObj).filter((g: any) => g && g.passed).length;

  return (
    <div id="admitted_leadership_school" className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 py-5 md:py-7 transition-colors">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* LEFT DEEP NAVY SIDEBAR (Desktop Rail + Compact Mobile Strip) */}
        <aside className="w-full lg:w-64 shrink-0 rounded-2xl bg-[#0B254D] text-white shadow-md overflow-hidden no-print">
          {/* Brand Crest */}
          <div className="p-4 border-b border-white/10 flex items-center gap-3">
            <img
              src={zionLogo}
              alt="Zion Digital Crest"
              className="h-10 w-10 rounded-full object-contain border border-[#F5B82E]/70 bg-slate-950 shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0 text-left">
              <p className="font-display text-sm font-bold tracking-wide text-white truncate">
                ZION DIGITAL
              </p>
              <p className="text-[11px] text-blue-200/80 truncate">
                Leadership &amp; Bible School
              </p>
            </div>
          </div>

          {/* Mobile Horizontal Switcher */}
          <div className="lg:hidden p-2.5 flex items-center gap-2 overflow-x-auto scrollbar-none">
            {portalItems.map((portal) => {
              const Icon = portal.icon;
              const isActive = activePortal === portal.id;
              return (
                <button
                  key={portal.id}
                  type="button"
                  onClick={() => {
                    setActivePortal(portal.id as any);
                    setSelectedLesson(null);
                    setShowAssessment(false);
                    setAssessmentResult(null);
                  }}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                    isActive
                      ? "bg-[#155EEF] text-white shadow-xs"
                      : "bg-white/10 text-blue-100 hover:bg-white/15"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{portal.label}</span>
                </button>
              );
            })}
          </div>

          {/* Desktop Vertical Navigation */}
          <nav className="hidden lg:block p-3 space-y-1">
            {portalItems.map((portal) => {
              const Icon = portal.icon;
              const isActive = activePortal === portal.id;
              return (
                <button
                  key={portal.id}
                  type="button"
                  onClick={() => {
                    setActivePortal(portal.id as any);
                    setSelectedLesson(null);
                    setShowAssessment(false);
                    setAssessmentResult(null);
                  }}
                  className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition cursor-pointer ${
                    isActive
                      ? "bg-[#155EEF] text-white shadow-xs"
                      : "text-blue-100/85 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <span className="block truncate">{portal.label}</span>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Status & Diploma Footer Box */}
          <div className="hidden lg:block p-3.5 border-t border-white/10 space-y-2.5 text-xs bg-black/15">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-blue-200/80">Cohort Status</span>
              <span className="font-mono font-bold text-emerald-300">ADMITTED</span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-blue-200/80">Tuition</span>
              <span className="font-semibold text-[#F5B82E]">Free Study</span>
            </div>
            {certStatus === "approved" ? (
              <button
                type="button"
                onClick={() => setShowCertificateView(true)}
                className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-3 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>View Diploma</span>
              </button>
            ) : certStatus === "pending" ? (
              <div className="w-full rounded-xl bg-white/10 text-[#F5B82E] py-2 px-3 text-[11px] font-bold text-center">
                Diploma Pending Review
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowPaymentModal(true)}
                className="w-full rounded-xl bg-[#F5B82E] hover:bg-[#E5A91E] text-[#0B254D] py-2 px-3 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Award className="h-3.5 w-3.5" />
                <span>Diploma · KES {certificateFee}</span>
              </button>
            )}
          </div>
        </aside>

        {/* RIGHT MAIN CONTENT COLUMN */}
        <div className="flex-1 min-w-0 w-full space-y-6">
          {/* UNIFIED CONSTITUENT SCHOOLS SWITCHER */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
            <div className="flex items-center gap-2 px-2">
              <GraduationCap className="h-4 w-4 text-[#155EEF]" />
              <span className="text-xs font-bold text-[#0B254D] dark:text-white uppercase tracking-wider">
                Zion Unified Schools
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {([
                { id: "all", label: "All Academies", portal: "student" },
                { id: "leadership", label: "Leadership Institute", portal: "student" },
                { id: "computer", label: "Computer & Tech Academy", portal: "student" },
                { id: "bible", label: "Bible Institute", portal: "student" },
                { id: "professional", label: "Professional Academy", portal: "student" },
                { id: "innovation", label: "Innovation Centre", portal: "student" },
                { id: "publishing", label: "Publishing House", portal: "student" },
                { id: "academics", label: "8-4-4 & CBC Academics", portal: "academics" },
              ] as const).map((sch) => {
                const isSelected = activeSchool === sch.id;
                return (
                  <button
                    key={sch.id}
                    type="button"
                    onClick={() => {
                      setActiveSchool(sch.id);
                      localStorage.setItem("WAFULA_ACTIVE_SCHOOL", sch.id);
                      setSelectedLesson(null);
                      setShowAssessment(false);
                      setAssessmentResult(null);
                      if (sch.portal === "academics") {
                        setActivePortal("academics");
                      } else {
                        setActivePortal("student");
                      }
                    }}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      isSelected
                        ? "bg-[#155EEF] text-white shadow-xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-[#EFF6FF] hover:text-[#155EEF]"
                    }`}
                  >
                    {sch.label}
                  </button>
                );
              })}
            </div>
          </div>

          {aiNotice && (
            <div
              className={`rounded-xl border px-4 py-3 text-xs font-medium flex items-center justify-between gap-2 no-print ${
                aiNotice.type === "ok"
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200 dark:border-emerald-800"
                  : "border-rose-300 bg-rose-50 text-rose-900 dark:bg-rose-950/30 dark:text-rose-200 dark:border-rose-800"
              }`}
            >
              <span>{aiNotice.text}</span>
              <button
                type="button"
                onClick={() => setAiNotice(null)}
                className="font-semibold underline cursor-pointer shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* OVERVIEW DASHBOARD (Matching Screenshot School Panel) */}
          {activePortal === "overview" && (
            <div className="space-y-6 text-left">
              {/* 1. Welcome Hero Banner */}
              <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0B254D] via-[#123A78] to-[#155EEF] text-white shadow-sm">
                <img
                  src={schoolHeroImg}
                  alt="Zion Digital School Campus"
                  className="pointer-events-none absolute inset-y-0 right-0 h-full w-full sm:w-3/5 object-cover opacity-35"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B254D] via-[#0B254D]/85 to-transparent" />

                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5 px-6 py-7 sm:px-8 sm:py-8">
                  <div className="space-y-2 max-w-xl">
                    <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
                      Welcome to{" "}
                      <span className="text-[#F5B82E] block sm:inline">Zion Digital School</span>
                    </h1>
                    <p className="text-xs sm:text-sm text-blue-100 font-medium tracking-wide">
                      Learn &middot; Excel &middot; Serve
                    </p>
                    <p className="text-xs text-blue-100/80 max-w-md pt-0.5">
                      Integrated Leadership, Theology, 8-4-4 &amp; CBC academic center with verified M-Pesa certification.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setActivePortal("workspace")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5B82E] hover:bg-[#E5A91E] text-[#0B254D] font-bold px-4 py-2.5 text-xs shadow-xs transition cursor-pointer"
                    >
                      <Video className="h-3.5 w-3.5" />
                      <span>Google Classroom &amp; Meet</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePortal("student")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 text-white font-semibold px-4 py-2.5 text-xs transition cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Open Classroom</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePortal("academics")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 text-white font-semibold px-4 py-2.5 text-xs transition cursor-pointer"
                    >
                      <ClipboardList className="h-3.5 w-3.5" />
                      <span>8-4-4 / CBC Portal</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* 2. 4 KPI Stat Cards */}
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center gap-3.5 shadow-2xs">
                  <div className="h-11 w-11 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#155EEF] dark:text-blue-400 flex items-center justify-center shrink-0">
                    <Users className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xl sm:text-2xl font-bold text-[#0B254D] dark:text-white tabular-nums leading-tight">
                      {schoolMetrics.studentsCount.toLocaleString()}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Students</p>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center gap-3.5 shadow-2xs">
                  <div className="h-11 w-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xl sm:text-2xl font-bold text-[#0B254D] dark:text-white tabular-nums leading-tight">
                      {schoolMetrics.teachersCount.toLocaleString()}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Teachers</p>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center gap-3.5 shadow-2xs">
                  <div className="h-11 w-11 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xl sm:text-2xl font-bold text-[#0B254D] dark:text-white tabular-nums leading-tight">
                      {schoolMetrics.attendanceRate}%
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Attendance</p>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center gap-3.5 shadow-2xs">
                  <div className="h-11 w-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <DollarSign className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-lg sm:text-xl font-bold text-[#0B254D] dark:text-white tabular-nums leading-tight truncate">
                      KES {schoolMetrics.feesCollectedKes.toLocaleString()}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Fees Collected</p>
                  </div>
                </div>
              </div>

              {/* 3. Middle 2-Column Grid: Academic Performance Chart + Quick Access */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Academic Performance Grouped BarChart */}
                <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-base font-bold text-[#0B254D] dark:text-white">
                        Academic Performance
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {passedCount > 0
                          ? `Your completed modules: ${passedCount} · Term mean averages across school levels`
                          : "Term mean averages across school tracks & classes"}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2.5 w-2.5 rounded-xs bg-[#155EEF]" /> Term 1
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2.5 w-2.5 rounded-xs bg-[#10B981]" /> Term 2
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2.5 w-2.5 rounded-xs bg-[#F5B82E]" /> Term 3
                      </span>
                    </div>
                  </div>

                  <div className="h-56 w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={schoolMetrics.performanceData} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis dataKey="level" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{
                            borderRadius: "10px",
                            borderColor: "#E2E8F0",
                            fontSize: "12px",
                          }}
                        />
                        <Bar dataKey="term1" name="Term 1" fill="#155EEF" radius={[4, 4, 0, 0]} barSize={12} />
                        <Bar dataKey="term2" name="Term 2" fill="#10B981" radius={[4, 4, 0, 0]} barSize={12} />
                        <Bar dataKey="term3" name="Term 3" fill="#F5B82E" radius={[4, 4, 0, 0]} barSize={12} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                {/* Quick Access 9-Tile Grid */}
                <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-[#0B254D] dark:text-white">
                      Quick Access
                    </h2>
                    <span className="text-[11px] text-slate-400">9 School Departments</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      {
                        label: "Admissions",
                        icon: UserPlus,
                        tint: "bg-blue-50 text-[#155EEF] dark:bg-blue-950/50 dark:text-blue-300",
                        onClick: () => setShowEnrolmentModal(true),
                      },
                      {
                        label: "Students",
                        icon: GraduationCap,
                        tint: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-300",
                        onClick: () => setActivePortal("student"),
                      },
                      {
                        label: "Teachers",
                        icon: Users,
                        tint: "bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-300",
                        onClick: () => {
                          if (isAuthorizedTeacher) {
                            setActivePortal("teacher");
                          } else {
                            setOperationsTab("communication");
                            setActivePortal("operations");
                          }
                        },
                      },
                      {
                        label: "Academics",
                        icon: ClipboardList,
                        tint: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300",
                        onClick: () => setActivePortal("academics"),
                      },
                      {
                        label: "Examinations",
                        icon: CheckSquare,
                        tint: "bg-purple-50 text-purple-600 dark:bg-purple-950/50 dark:text-purple-300",
                        onClick: () => setActivePortal("student"),
                      },
                      {
                        label: "Attendance",
                        icon: Calendar,
                        tint: "bg-teal-50 text-teal-600 dark:bg-teal-950/50 dark:text-teal-300",
                        onClick: () => {
                          setOperationsTab("discipline");
                          setActivePortal("operations");
                        },
                      },
                      {
                        label: "Timetable",
                        icon: Clock,
                        tint: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300",
                        onClick: () => {
                          setOperationsTab("timetable");
                          setActivePortal("operations");
                        },
                      },
                      {
                        label: "Finance",
                        icon: DollarSign,
                        tint: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
                        onClick: () =>
                          isUserAdminOrSeniorTeacher ? setActivePortal("financial") : setShowPaymentModal(true),
                      },
                      {
                        label: "Communication",
                        icon: Megaphone,
                        tint: "bg-slate-100 text-[#0B254D] dark:bg-slate-800 dark:text-blue-200",
                        onClick: () => {
                          setOperationsTab("communication");
                          setActivePortal("operations");
                        },
                      },
                    ].map((tile) => {
                      const TileIcon = tile.icon;
                      return (
                        <button
                          key={tile.label}
                          type="button"
                          onClick={tile.onClick}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 hover:bg-[#EFF6FF] dark:hover:bg-slate-800 hover:border-[#155EEF]/40 p-3 flex flex-col items-center justify-center gap-2 text-center transition cursor-pointer"
                        >
                          <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${tile.tint}`}>
                            <TileIcon className="h-4 w-4" />
                          </div>
                          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 leading-tight">
                            {tile.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* 3B. Attendance Trend & Fee Collection Analytics Row (Recharts) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-sm sm:text-base font-bold text-[#0B254D] dark:text-white">
                        Attendance Trend (%)
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Weekly cohort attendance consistency vs 95% target
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setOperationsTab("analytics");
                        setActivePortal("operations");
                      }}
                      className="text-[11px] font-semibold text-[#155EEF] hover:underline cursor-pointer"
                    >
                      Open Analytics &rarr;
                    </button>
                  </div>
                  <div className="h-48 w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={[
                          { week: "Wk 1", rate: 93 },
                          { week: "Wk 2", rate: 95 },
                          { week: "Wk 3", rate: 94 },
                          { week: "Wk 4", rate: schoolMetrics.attendanceRate || 96 },
                          { week: "Wk 5", rate: 97 },
                          { week: "Wk 6", rate: schoolMetrics.attendanceRate || 96 },
                        ]}
                        margin={{ top: 6, right: 8, left: -16, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis dataKey="week" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                        <YAxis domain={[80, 100]} tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ borderRadius: "10px", borderColor: "#E2E8F0", fontSize: "12px" }} />
                        <Area type="monotone" dataKey="rate" name="Attendance %" stroke="#155EEF" fill="#155EEF" fillOpacity={0.18} strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-sm sm:text-base font-bold text-[#0B254D] dark:text-white">
                        Fee Collection Report (KES)
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Verified M-Pesa &amp; eCitizen tuition receipts
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => (isUserAdminOrSeniorTeacher ? setActivePortal("financial") : setShowPaymentModal(true))}
                      className="text-[11px] font-semibold text-[#155EEF] hover:underline cursor-pointer"
                    >
                      Finance Desk &rarr;
                    </button>
                  </div>
                  <div className="h-48 w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={[
                          { month: "Jan", collected: 380000 },
                          { month: "Feb", collected: 445000 },
                          { month: "Mar", collected: 490000 },
                          { month: "Apr", collected: 460000 },
                          { month: "May", collected: Math.max(510000, schoolMetrics.feesCollectedKes || 0) },
                        ]}
                        margin={{ top: 6, right: 8, left: -12, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 10, fill: "#64748B" }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ borderRadius: "10px", borderColor: "#E2E8F0", fontSize: "12px" }} />
                        <Bar dataKey="collected" name="Fees (KES)" fill="#F5B82E" radius={[6, 6, 0, 0]} barSize={24} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              </div>

              {/* 3C. Campus Life & Learning Environments Strip */}
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#0B254D] dark:text-white">
                      Campus Life &amp; Learning Spaces
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Explore classrooms, Bible seminars, ICT labs, and the Zion reference library
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActivePortal("operations")}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#0B254D] hover:bg-[#155EEF] text-white px-3.5 py-2 text-xs font-semibold transition cursor-pointer"
                  >
                    <span>Explore All 18 Modules</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { title: "Leadership Classrooms", sub: "Cohort lectures & mentoring", img: schoolHeroImg, action: () => { setActiveSchool("leadership"); localStorage.setItem("WAFULA_ACTIVE_SCHOOL", "leadership"); setActivePortal("student"); } },
                    { title: "Bible & Theology Wing", sub: "Scripture & covenant ministry", img: bibleImg, action: () => { setActiveSchool("bible"); localStorage.setItem("WAFULA_ACTIVE_SCHOOL", "bible"); setBibleSubView("seminary"); setActivePortal("student"); } },
                    { title: "ICT & Computing Labs", sub: "Practical digital skillsets", img: computerImg, action: () => { setActiveSchool("computer"); localStorage.setItem("WAFULA_ACTIVE_SCHOOL", "computer"); setActivePortal("student"); } },
                    { title: "Academic Reference Library", sub: "Books, guides & study texts", img: bookstoreImg, action: () => setActivePortal("library") },
                  ].map((space) => (
                    <button
                      key={space.title}
                      type="button"
                      onClick={space.action}
                      className="group relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 text-left bg-slate-900 aspect-[16/10] cursor-pointer"
                    >
                      <img
                        src={space.img}
                        alt={space.title}
                        className="h-full w-full object-cover opacity-85 group-hover:scale-105 transition duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0B254D]/95 via-[#0B254D]/35 to-transparent" />
                      <div className="absolute bottom-2.5 left-3 right-3 text-white">
                        <p className="text-xs font-bold leading-snug">{space.title}</p>
                        <p className="text-[10px] text-blue-100/85 truncate">{space.sub}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              {/* 4. Bottom 2-Column Grid: Announcements & Upcoming Events */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-[#0B254D] dark:text-white flex items-center gap-2">
                      <Megaphone className="h-4 w-4 text-[#155EEF]" />
                      <span>Announcements</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => onNavigate?.("announcements")}
                      className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#155EEF] hover:underline cursor-pointer"
                    >
                      <span>View All</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {schoolMetrics.announcements.map((ann) => (
                      <div key={ann.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-xs sm:text-sm font-semibold text-[#0B254D] dark:text-white truncate">
                            {ann.title}
                          </h3>
                          <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                            {ann.date}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                          {ann.summary}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-[#0B254D] dark:text-white flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-[#155EEF]" />
                      <span>Upcoming Events</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActivePortal("academics")}
                      className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#155EEF] hover:underline cursor-pointer"
                    >
                      <span>View All</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {schoolMetrics.events.map((evt) => (
                      <button
                        key={evt.id}
                        type="button"
                        onClick={() => setActivePortal(evt.portal)}
                        className="w-full flex items-center gap-3.5 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-[#155EEF]/40 hover:bg-slate-50 dark:hover:bg-slate-800/50 p-3 text-left transition cursor-pointer"
                      >
                        <div className="h-11 w-11 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/50 text-[#155EEF] dark:text-blue-300 flex flex-col items-center justify-center shrink-0">
                          <span className="text-sm font-bold leading-none tabular-nums">{evt.day}</span>
                          <span className="text-[9px] font-bold uppercase tracking-wider mt-0.5">{evt.month}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs sm:text-sm font-semibold text-[#0B254D] dark:text-white truncate">
                            {evt.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {evt.dateLabel}
                          </p>
                        </div>
                        <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}

      {activePortal === "academics" && (
        <div className="space-y-5 text-left">
          {academicMsg && (
            <div
              className={`rounded-xl border px-4 py-3 text-xs font-medium flex items-center justify-between gap-2 no-print ${
                academicMsg.type === "ok"
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200 dark:border-emerald-800"
                  : "border-rose-300 bg-rose-50 text-rose-900 dark:bg-rose-950/30 dark:text-rose-200 dark:border-rose-800"
              }`}
            >
              <span>{academicMsg.text}</span>
              <button
                type="button"
                onClick={() => setAcademicMsg(null)}
                className="font-semibold underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {isAuthorizedTeacher ? (
            <SchoolAcademics
              instId={academicCtx.institutions[0]?.id || "zion_academy"}
              instName={academicCtx.institutions[0]?.name || "Zion Digital Leadership & Bible Academy"}
              canManage={isUserAdmin}
              students={academicCtx.students}
              run={runAcademicAction}
              onStudentsChanged={loadAcademicContext}
            />
          ) : academicCtx.students.some((s) => s.classId) ? (
            <MyResults
              students={academicCtx.students}
              childIds={academicCtx.childIds}
              terms={academicCtx.terms}
              classes={academicCtx.classes}
              institutions={academicCtx.institutions}
            />
          ) : (
            <div className="rounded-2xl border border-border-main bg-bg-surface p-8 text-center text-xs text-text-secondary space-y-2">
              <p className="font-semibold text-sm text-text-primary">No Academic Report Card Linked Yet</p>
              <p>
                Once your school administrator places your student record ({currentUser?.email || "your account"}) into an 8-4-4 or CBC class, your term report cards and attendance summary will appear here.
              </p>
            </div>
          )}
        </div>
      )}

      {activePortal === "operations" && (
        <SchoolModulesPanel
          instId={academicCtx.institutions[0]?.id || "zion_academy"}
          currentUser={currentUser}
          isStaff={isAuthorizedTeacher}
          classes={academicCtx.classes}
          students={academicCtx.students}
          initialSubTab={operationsTab}
        />
      )}

      {activePortal === "student" && (
        <div className="grid gap-6 lg:grid-cols-12">
        
        {/* Left Hand Sidebar: Course Syllabus Selector */}
        <div className="lg:col-span-4 space-y-5">
          
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 text-left shadow-sm transition-colors">
            
            {/* School selection tabs */}
            <div className="flex border-b border-slate-100 dark:border-slate-800 mb-4 text-[10.5px] font-bold text-slate-500 gap-1 overflow-x-auto scrollbar-none">
              {(
                [
                  { id: "leadership", label: "Leadership", activeClass: "text-[#155EEF] border-[#155EEF] dark:text-blue-400 dark:border-blue-400" },
                  { id: "computer", label: "Computer & Tech", activeClass: "text-emerald-700 border-emerald-600 dark:text-emerald-400 dark:border-emerald-400" },
                  { id: "bible", label: "Bible Institute", activeClass: "text-amber-600 border-[#F5B82E] dark:text-[#F5B82E] dark:border-[#F5B82E]" },
                  { id: "professional", label: "Professional", activeClass: "text-[#155EEF] border-[#155EEF] dark:text-blue-400 dark:border-blue-400" },
                  { id: "innovation", label: "Innovation", activeClass: "text-[#0B254D] border-[#0B254D] dark:text-blue-300 dark:border-blue-300" },
                  { id: "publishing", label: "Publishing", activeClass: "text-[#155EEF] border-[#155EEF] dark:text-blue-400 dark:border-blue-400" },
                  { id: "all", label: "All Academies", activeClass: "text-[#0B254D] border-[#0B254D] dark:text-blue-300 dark:border-blue-300" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveSchool(tab.id);
                    localStorage.setItem("WAFULA_ACTIVE_SCHOOL", tab.id);
                    setSelectedLesson(null);
                    setShowAssessment(false);
                    setAssessmentResult(null);
                  }}
                  className={`pb-2.5 px-2 text-center border-b-2 transition uppercase tracking-wider cursor-pointer whitespace-nowrap ${
                    activeSchool === tab.id ? `${tab.activeClass} font-black` : "border-transparent hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setActiveSchool("academics");
                  localStorage.setItem("WAFULA_ACTIVE_SCHOOL", "academics");
                  setActivePortal("academics");
                }}
                className={`pb-2.5 px-2 text-center border-b-2 transition uppercase tracking-wider cursor-pointer whitespace-nowrap ${
                  activeSchool === "academics" ? "text-[#155EEF] border-[#155EEF] font-black" : "border-transparent hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                8-4-4 &amp; CBC
              </button>
            </div>

            {activeSchool === "bible" && (
              <div className="mb-3 flex rounded-xl bg-slate-100 dark:bg-slate-900 p-1 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setBibleSubView("lessons")}
                  className={`flex-1 rounded-lg py-1.5 transition cursor-pointer ${
                    bibleSubView === "lessons" ? "bg-white dark:bg-slate-800 text-[#0B254D] dark:text-white shadow-2xs" : "text-slate-500"
                  }`}
                >
                  Syllabus Modules
                </button>
                <button
                  type="button"
                  onClick={() => setBibleSubView("seminary")}
                  className={`flex-1 rounded-lg py-1.5 transition cursor-pointer ${
                    bibleSubView === "seminary" ? "bg-white dark:bg-slate-800 text-[#0B254D] dark:text-white shadow-2xs" : "text-slate-500"
                  }`}
                >
                  11-Track Seminary
                </button>
              </div>
            )}

            <h3 className="font-display text-xs font-extrabold text-[#0B254D] dark:text-slate-100 mb-4 flex items-center space-x-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <BookCheck className={`h-4 w-4 ${activeSchool === "all" ? "text-[#0B254D] dark:text-blue-300" : activeSchool === "bible" ? "text-amber-600 dark:text-[#F5B82E]" : activeSchool === "computer" ? "text-emerald-600 dark:text-emerald-400" : "text-[#155EEF] dark:text-blue-400"}`} />
              <span>
                {activeSchool === "all"
                  ? "Combined Unified Syllabus (All 6 Academies)"
                  : activeSchool === "computer"
                  ? "Zion Computer & Technology Academy"
                  : activeSchool === "bible"
                  ? "Zion Bible Institute"
                  : activeSchool === "professional"
                  ? "Zion Professional Academy"
                  : activeSchool === "innovation"
                  ? "Zion Innovation Centre"
                  : activeSchool === "publishing"
                  ? "Zion Digital Publishing House"
                  : "Zion Leadership Institute"}
              </span>
            </h3>

            <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
              {activeLessonsList.map((l) => (
                <button
                  key={l.id}
                  onClick={() => handleStartLesson(l)}
                  className={`flex w-full items-start justify-between rounded-xl p-3.5 text-left border transition cursor-pointer ${
                    selectedLesson?.id === l.id 
                      ? BIBLE_LESSONS.some(comp => comp.id === l.id)
                        ? "border-[#F5B82E] bg-amber-50/60 dark:bg-amber-950/25 text-amber-950 dark:text-amber-300"
                        : "border-[#155EEF] bg-blue-50/60 dark:bg-blue-950/25 text-[#0B254D] dark:text-blue-200" 
                      : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-800 dark:text-slate-200"
                  }`}
                >
                  <div className="min-w-0 flex-1 pr-1.5">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      {l.courseCode && (
                        <span className="font-mono text-[9px] font-black uppercase tracking-wider bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 px-1.5 py-0.5 rounded leading-none shrink-0 border border-stone-300/30">
                          {l.courseCode}
                        </span>
                      )}
                      {l.courseFee !== undefined && (
                        <span className="font-mono text-[9.5px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-1 py-0.5 rounded leading-none">
                          KES {l.courseFee.toLocaleString()}
                        </span>
                      )}
                    </div>
                    <h4 className="text-[11.5px] font-black uppercase tracking-wide text-stone-900 dark:text-stone-50 leading-snug">{l.topic}</h4>
                    <p className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5 truncate">{l.slogan}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-stone-400 mt-1" />
                </button>
              ))}
            </div>

            {/* Course Enrollment Portal section (Continuing & Repeat Courses) */}
            <div className="border-t border-stone-200 dark:border-stone-800 pt-4 mt-4 space-y-3">
              <div className="bg-stone-50 dark:bg-stone-900/60 p-3.5 rounded-2xl border border-stone-200 dark:border-stone-800">
                <span className="text-[8.5px] uppercase tracking-widest font-mono font-extrabold text-stone-400 dark:text-stone-500 block mb-1">OFFICE OF THE REGISTRAR</span>
                <h4 className="text-xs font-black text-stone-900 dark:text-stone-100 uppercase tracking-tight mb-2">Continuing &amp; Repeat Course Enrollment</h4>
                <p className="text-[10px] text-stone-500 dark:text-stone-400 leading-relaxed mb-3">Register officially for core, continuing, or repeat/supplementary leadership, ICT, and Bible school classes with certified Zion code indices.</p>
                <button
                  type="button"
                  onClick={() => {
                    if (!enrolmentSelectedCourseId && PREBUILT_LESSONS.length > 0) {
                      setEnrolmentSelectedCourseId(PREBUILT_LESSONS[0].id);
                    }
                    setShowEnrolmentModal(true);
                  }}
                  className="w-full py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-black text-[10px] uppercase tracking-wider rounded-xl transition cursor-pointer text-center block shadow-sm border border-blue-800/20"
                >
                  Open Enrollment Form
                </button>
              </div>

              {/* Student active enrollment ledger logs */}
              {enrolmentList.length > 0 && (
                <div className="bg-white dark:bg-slate-950 p-3 shadow-xs rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="text-[8.5px] font-mono tracking-widest text-emerald-600 dark:text-emerald-400 font-extrabold block uppercase mb-2">Active Course Registrations ({enrolmentList.length})</span>
                  <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-0.5">
                    {enrolmentList.map((enr: any) => (
                      <div key={enr.id} className="p-2 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 rounded-lg text-left text-[10px]">
                        <div className="flex justify-between font-bold text-slate-800 dark:text-slate-200">
                          <span className="truncate max-w-[130px]">{enr.courseTopic}</span>
                          <span className="font-mono text-slate-600 dark:text-slate-400 shrink-0">{enr.courseCode.split('/')[0]}</span>
                        </div>
                        <div className="flex justify-between items-center text-[9px] text-slate-500 dark:text-slate-400 mt-1 font-mono">
                          <span>Index: {enr.admNo}</span>
                          <span className="uppercase text-emerald-600 dark:text-emerald-400 font-bold">Registered</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Student Self-Service Desk: Digital ID Card, Fee Statement & Support Ticket */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] uppercase tracking-widest font-mono font-extrabold text-[#155EEF]">
                    Student Portal Services
                  </span>
                  <span className="text-[10px] font-mono font-bold text-slate-500">
                    ID: {enrolmentList[0]?.admNo || academicCtx.students[0]?.admNo || "ZD-2026-001"}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setShowStudentIdModal(true)}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-[#155EEF] px-2.5 py-2 text-[11px] font-bold text-[#0B254D] dark:text-white cursor-pointer transition"
                  >
                    Student ID Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFeeStatementModal(true)}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-[#155EEF] px-2.5 py-2 text-[11px] font-bold text-[#0B254D] dark:text-white cursor-pointer transition"
                  >
                    Fees &amp; Receipts
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSupportDesk((p) => !p)}
                  className="w-full rounded-xl bg-[#0B254D] hover:bg-[#155EEF] text-white py-2 px-3 text-[11px] font-bold cursor-pointer transition"
                >
                  {showSupportDesk ? "Close Student Support Desk" : "Contact Tutor / Finance Support"}
                </button>
                {showSupportDesk && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2 text-left">
                    <select
                      value={supportTarget}
                      onChange={(e) => setSupportTarget(e.target.value as any)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-[11px] font-semibold"
                    >
                      <option value="Academic Tutor">Academic Tutor Desk</option>
                      <option value="Finance Office">Finance &amp; Fee Office</option>
                      <option value="Registrar">Registrar &amp; Admissions</option>
                    </select>
                    <input
                      type="text"
                      value={supportSubject}
                      onChange={(e) => setSupportSubject(e.target.value)}
                      placeholder="Issue or inquiry subject..."
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-[11px]"
                    />
                    <textarea
                      rows={2}
                      value={supportBody}
                      onChange={(e) => setSupportBody(e.target.value)}
                      placeholder="Describe your academic, CAT, or fee query..."
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!supportSubject.trim() || !supportBody.trim()) {
                          setAiNotice({ type: "err", text: "Please enter both subject and details for your support ticket." });
                          return;
                        }
                        const ticket = {
                          id: `tkt_${Date.now()}`,
                          target: supportTarget,
                          subject: supportSubject.trim(),
                          body: supportBody.trim(),
                          status: "Submitted",
                          createdAt: new Date().toLocaleDateString(),
                        };
                        const next = [ticket, ...supportTickets];
                        setSupportTickets(next);
                        localStorage.setItem("ZION_STUDENT_SUPPORT_TICKETS", JSON.stringify(next));
                        setSupportSubject("");
                        setSupportBody("");
                        setAiNotice({ type: "ok", text: `Support request sent to ${ticket.target}. Ref: ${ticket.id}` });
                      }}
                      className="w-full rounded-lg bg-[#155EEF] hover:bg-[#0F49C7] text-white py-1.5 text-[11px] font-bold cursor-pointer"
                    >
                      Submit Support Ticket
                    </button>
                    {supportTickets.length > 0 && (
                      <div className="space-y-1 max-h-24 overflow-y-auto pt-1">
                        {supportTickets.slice(0, 3).map((t) => (
                          <div key={t.id} className="rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2 py-1 text-[10px]">
                            <div className="flex justify-between font-bold text-[#0B254D] dark:text-white">
                              <span className="truncate">{t.subject}</span>
                              <span className="text-emerald-600">{t.status}</span>
                            </div>
                            <span className="text-slate-400">{t.target} · {t.createdAt}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* AI Course Topic Generator (Available to Signed-In Students & Faculty) */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-[#F4F8FF] to-white dark:from-slate-900 dark:to-slate-950 p-5 text-left space-y-4 shadow-sm transition-colors">
            <div className="flex items-center space-x-1.5 text-[#155EEF] dark:text-blue-400 font-bold text-xs uppercase tracking-wider">
              <Sparkles className="h-4 w-4" />
              <span>AI Course Generator (Gemini Hydrogen 4)</span>
            </div>
            
            {!currentUser || currentUser.role === "guest" ? (
              <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-center space-y-2">
                <ShieldAlert className="h-5 w-5 text-[#155EEF] mx-auto" />
                <span className="text-[10px] font-bold text-slate-700 dark:text-slate-200 block uppercase tracking-wide">Sign In Required</span>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  Sign in as a student, tutor, or manager to generate custom lessons, study notes, and practice quizzes.
                </p>
                <button
                  type="button"
                  onClick={onLogIn}
                  className="rounded-lg bg-[#0B254D] hover:bg-[#155EEF] text-white px-3.5 py-1.5 text-[11px] font-bold cursor-pointer"
                >
                  Sign In to Use AI
                </button>
              </div>
            ) : (
              <>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
                  Enter any leadership, computing, theological, or publishing topic. Gemini Hydrogen 4 builds full study notes and a 5-question graded assessment.
                </p>

                <div className="space-y-2">
                  <input
                    type="text"
                    value={customTopic}
                    onChange={(e) => setCustomTopic(e.target.value)}
                    placeholder="e.g. serverless routing or public finance"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs outline-none focus:ring-1 focus:ring-[#155EEF] cursor-text text-slate-900 dark:text-slate-100 placeholder-slate-400"
                  />
                  <button
                    onClick={handleGenerateCustom}
                    disabled={isGeneratingCustom || !customTopic.trim()}
                    className="w-full flex items-center justify-center space-x-1 rounded-xl bg-[#155EEF] hover:bg-[#0F49C7] py-3 text-xs font-extrabold text-white transition disabled:opacity-40 cursor-pointer shadow-xs uppercase tracking-wider"
                  >
                    {isGeneratingCustom ? (
                      <>
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        <span>Formulating Scholarly Notes...</span>
                      </>
                    ) : (
                      <>
                        <Sparkle className="h-3.5 w-3.5 shrink-0" />
                        <span>Synthesize Custom Class</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>

        </div>

        {/* Center/Right Hand Display: Learning notes, illustration photos, and assessments */}
        <div className="lg:col-span-8 space-y-6 text-left">
          
          {/* Ask AI Teacher Solver panel */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-colors">
            <h3 className="font-display text-xs font-extrabold uppercase text-[#155EEF] dark:text-blue-400 tracking-wider flex items-center mb-3">
              <Sparkle className="h-4 w-4 mr-1.5 text-[#155EEF] dark:text-blue-400 shrink-0" />
              <span>AI Problem Solver &amp; Classroom Tutor</span>
            </h3>

            {!currentUser || currentUser.role === "guest" ? (
              <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl text-center space-y-2">
                <ShieldAlert className="h-5 w-5 text-[#155EEF] mx-auto" />
                <span className="text-[10.5px] font-bold text-slate-700 dark:text-slate-200 block uppercase">Sign In To Ask The AI Tutor</span>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  Students and faculty can ask study, theology, ICT, and leadership questions once signed in.
                </p>
                <button
                  type="button"
                  onClick={onLogIn}
                  className="rounded-lg bg-[#0B254D] hover:bg-[#155EEF] text-white px-3.5 py-1.5 text-[11px] font-bold cursor-pointer"
                >
                  Sign In
                </button>
              </div>
            ) : (
              <>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-4 font-sans">
                  Solve complex coding loops, organization conflicts, biblical questions, mathematical formulations, or seek administrative guidance instantly.
                </p>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input 
                    type="text"
                    placeholder="Ask AI tutor a leadership, computing, or biblical question..."
                    value={aiTeacherQuestion}
                    onChange={(e) => setAiTeacherQuestion(e.target.value)}
                    className="flex-grow text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3 cursor-text text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-[#155EEF]"
                  />
                  <button
                    onClick={handleAskQuestion}
                    disabled={isAskingAi || !aiTeacherQuestion.trim()}
                    className="bg-[#155EEF] hover:bg-[#0F49C7] text-white font-black text-xs uppercase tracking-wider rounded-xl px-4 py-3 shrink-0 transition cursor-pointer disabled:opacity-45 shadow-sm"
                  >
                    {isAskingAi ? "Solving..." : "Ask AI Teacher"}
                  </button>
                </div>

                {aiTeacherAnswer && (
                  <div className="mt-4 p-4 rounded-xl bg-orange-50/60 dark:bg-amber-950/20 border border-orange-200/60 dark:border-amber-800/40 text-xs text-stone-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                    <span className="font-bold text-orange-950 dark:text-amber-300 block mb-1">AI Teacher Solver:</span>
                    {aiTeacherAnswer}
                  </div>
                )}
              </>
            )}
          </div>

          {activeSchool === "bible" && bibleSubView === "seminary" && !selectedLesson ? (
            <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 sm:p-5">
              <BibleSchoolEnvironment
                currentUser={currentUser}
                onLogIn={onLogIn}
                onNavigate={onNavigate}
              />
            </div>
          ) : selectedLesson ? (
            <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-6 shadow-sm space-y-6 transition-colors">
              
               {/* Slogan Title banner */}
              <div className="border-b border-stone-100 dark:border-stone-900 pb-4 flex justify-between items-start gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-[9px] uppercase tracking-widest font-mono font-extrabold text-stone-400">LECTURE STUDY BRIEF</span>
                    {selectedLesson.courseCode && (
                      <span className="text-[9.5px] font-mono font-black bg-amber-500/10 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300 px-2 py-0.5 rounded border border-amber-500/20">
                        CODE: {selectedLesson.courseCode}
                      </span>
                    )}
                    {selectedLesson.courseFee !== undefined && (
                      <span className="text-[9.5px] font-mono font-black bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/20">
                        TUITION: KES {selectedLesson.courseFee.toLocaleString()}
                      </span>
                    )}
                    {selectedLesson.duration && (
                      <span className="text-[9.5px] font-mono font-bold bg-blue-500/10 text-blue-700 dark:bg-blue-400/15 dark:text-blue-300 px-2 py-0.5 rounded border border-blue-500/20">
                        DURATION: {selectedLesson.duration}
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-2xl font-black text-stone-900 dark:text-stone-50">{selectedLesson.topic}</h3>
                  <p className="text-xs font-mono font-bold text-red-700 dark:text-rose-400 uppercase tracking-widest mt-1">"{selectedLesson.slogan}"</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLesson(null)}
                  className="text-[10px] font-bold text-stone-500 hover:text-stone-900 dark:hover:text-white px-2.5 py-1 rounded border border-stone-200 dark:border-stone-800 cursor-pointer"
                >
                  Close Topic
                </button>
              </div>

              {/* DYNAMIC COMPANION ILLUSTRATION PHOTO */}
              {(selectedLesson.imageUrl || isGeneratingIllustration) && (
                <div className="rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 h-64 relative flex items-center justify-center">
                  {isGeneratingIllustration ? (
                    <div className="space-y-2 text-center text-xs text-stone-400">
                      <RefreshCw className="h-8 w-8 animate-spin mx-auto text-red-700" />
                      <p className="font-mono uppercase font-bold text-[10px] tracking-widest">AI Generating Companion Photo Visual...</p>
                    </div>
                  ) : (
                    selectedLesson.imageUrl && (
                      <img 
                        src={selectedLesson.imageUrl} 
                        alt="Course Illustration" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    )
                  )}
                </div>
              )}

              {/* Comprehensive Detailed Notes Presentation */}
              <div className="space-y-4">
                <div className="text-stone-600 dark:text-stone-400 text-xs leading-relaxed italic border border-red-200 dark:border-rose-900/50 bg-red-50/40 dark:bg-rose-950/20 rounded-xl p-3.5">
                  {selectedLesson.intro}
                </div>

                <div className="space-y-4 pt-1">
                  <h4 className="text-xs font-black text-stone-900 dark:text-stone-100 uppercase tracking-wider flex items-center">
                    <BookOpen className="h-4 w-4 mr-1 text-red-700" />
                    <span>Extensive Curriculum Lesson Chapters</span>
                  </h4>
                  <div className="space-y-3.5">
                    {selectedLesson.points.map((pt, idx) => {
                      const sectionKey = `${selectedLesson.id}_${idx}`;
                      const isGeneratingThisSec = generatingSectionKey === sectionKey;
                      const hasNotesForThisSec = !!generatedSectionNotes[sectionKey];

                      const isComp = activeSchool === "computer";
                      const isBible = activeSchool === "bible";
                      const themeBtnBg = isComp 
                        ? "bg-blue-50 hover:bg-blue-100/80 text-blue-700 dark:bg-blue-950/35 dark:text-blue-300 dark:hover:bg-blue-900/40 border-blue-100 dark:border-blue-900/50" 
                        : (isBible ? "bg-amber-50 hover:bg-amber-100/80 text-amber-700 dark:bg-amber-950/35 dark:text-amber-300 dark:hover:bg-amber-900/40 border-amber-100 dark:border-amber-900/50" : "bg-red-50 hover:bg-red-100/80 text-red-700 dark:bg-red-950/35 dark:text-red-300 dark:hover:bg-red-900/40 border-red-100 dark:border-red-900/50");

                      return (
                        <div key={idx} className="p-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-900/40 text-xs flex flex-col gap-3 transition hover:shadow-xs">
                          <div>
                            <div className="font-bold text-stone-900 dark:text-stone-100 mb-1 uppercase font-mono tracking-wider flex items-center justify-between">
                              <span>Section {idx + 1}: {pt.split(":")[0]}</span>
                              {hasNotesForThisSec && (
                                <span className="text-[9px] font-mono font-bold bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-500/20 uppercase tracking-widest">
                                  Notes Compiled
                                </span>
                              )}
                            </div>
                            <p className="text-stone-700 dark:text-stone-300 leading-relaxed text-justify">
                              {pt.split(":").slice(1).join(":") || pt}
                            </p>
                          </div>

                          {/* Interactive Notes Interface */}
                          <div className="border-t border-stone-200/70 dark:border-stone-800/80 pt-3 mt-1 space-y-3">
                            {hasNotesForThisSec ? (
                              <div className="space-y-2.5">
                                <div className="flex items-center justify-between">
                                  <span className="font-mono text-[9px] uppercase font-black text-stone-400 tracking-wider flex items-center">
                                    <Sparkles className="h-3 w-3 mr-1 text-amber-500" />
                                    <span>Detailed Section Study-Guide</span>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setGeneratedSectionNotes(prev => {
                                        const next = { ...prev };
                                        delete next[sectionKey];
                                        return next;
                                      });
                                    }}
                                    className="text-[10px] font-bold text-stone-500 hover:text-red-600 uppercase tracking-tight cursor-pointer transition font-mono"
                                  >
                                    Collapse notes [x]
                                  </button>
                                </div>
                                <div className="p-4 bg-white dark:bg-stone-950 rounded-xl border border-emerald-200 dark:border-emerald-900/60 space-y-2 selection:bg-red-200 dark:selection:bg-red-800 leading-relaxed font-sans text-stone-700 dark:text-stone-300 text-left max-h-[300px] overflow-y-auto shadow-xs text-justify">
                                  {parseMarkdownToReact(generatedSectionNotes[sectionKey])}
                                </div>
                              </div>
                            ) : isGeneratingThisSec ? (
                              <div className="flex items-center justify-center space-x-2 py-3.5 bg-stone-100/50 dark:bg-stone-950/30 rounded-xl border border-stone-200/40 dark:border-stone-800/40">
                                <RefreshCw className={`h-4 w-4 animate-spin ${isComp ? "text-blue-500" : (isBible ? "text-amber-500" : "text-red-700")}`} />
                                <span className="font-mono font-bold text-[10.5px] text-stone-500 uppercase tracking-widest">
                                  AI Academic Compiler formulating lecture notes...
                                </span>
                              </div>
                            ) : (
                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => handleGenerateSectionNotes(pt, idx)}
                                  className={`flex items-center space-x-1.5 rounded-lg border px-3 py-1.5 text-[10.5px] font-bold tracking-wide uppercase transition cursor-pointer ${themeBtnBg}`}
                                >
                                  <BookOpen className="h-3.5 w-3.5" />
                                  <span>Compile Exhaustive Section Notes</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* ADVANCED STUDY NOTES COMPILER PANEL */}
                <div className="border-t border-stone-200 dark:border-stone-800 pt-5 mt-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-stone-50 dark:bg-stone-900/60 rounded-2xl border border-stone-200 dark:border-stone-800 p-5 mt-2">
                    <div className="space-y-1 text-left">
                      <h4 className="font-bold text-stone-900 dark:text-stone-100 text-sm">Draft Comprehensive Course Study Notes</h4>
                      <p className="text-stone-500 dark:text-stone-400 text-[11px]">Generate high-fidelity exhaustive academic lecture volumes based on this topic's guidelines using our advanced AI scholar.</p>
                    </div>
                    <button
                      type="button"
                      disabled={isGeneratingNotes}
                      onClick={handleGenerateDetailedNotes}
                      className="flex items-center justify-center space-x-1.5 shrink-0 rounded-xl bg-red-700 text-white font-bold py-2.5 px-4 text-xs hover:bg-stone-900 dark:hover:bg-stone-800 transition shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      {isGeneratingNotes ? (
                        <>
                          <RefreshCw className="h-3.5 w-3.5 animate-spin text-white" />
                          <span>Generating Notes...</span>
                        </>
                      ) : (
                        <>
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>Generate Detailed AI Notes</span>
                        </>
                      )}
                    </button>
                  </div>

                  {detailedStudyNotes && (
                    <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 shadow-xs animate-in fade-in duration-200 text-left text-xs max-h-[500px] overflow-y-auto font-sans leading-relaxed">
                      <div className="flex justify-between items-center border-b border-stone-200 dark:border-stone-800 pb-3 mb-4">
                        <span className="font-mono text-[10px] uppercase text-emerald-600 font-bold tracking-widest flex items-center">
                          <span className="h-2 w-2 rounded-full bg-emerald-500 mr-1.5" />
                          Grounded Scholar Release
                        </span>
                        <button
                          type="button"
                          onClick={() => setDetailedStudyNotes(null)}
                          className="text-stone-400 hover:text-stone-600 p-1 text-[11px] font-mono cursor-pointer"
                        >
                          Clear Notes [x]
                        </button>
                      </div>
                      <div className="space-y-1.5 selection:bg-red-200 dark:selection:bg-red-800">
                        {parseMarkdownToReact(detailedStudyNotes)}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* EXAM MODULE BUTTON / VIEW TRIGGER */}
              {!showAssessment ? (
                <div className="p-5 rounded-2xl bg-[#2C241E] text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border border-[#E7E1D8]">
                  <div className="flex-1 text-left">
                    <h4 className="font-bold text-sm uppercase">Faculty-Evaluated Scholarly Assessment</h4>
                    <p className="text-[11px] text-[#E7E1D8] mt-1 max-w-md">Challenge yourself with the timed multiple choice test verified by our server grading engine.</p>
                  </div>
                  
                  <div className="flex flex-wrap gap-2.5 shrink-0">
                    <button
                      onClick={handleBeginAssessment}
                      disabled={isStartingExam}
                      className="bg-[#A8421B] hover:bg-[#8F3614] text-white font-bold text-[11px] uppercase tracking-wider py-2.5 px-4 rounded-xl transition cursor-pointer shadow disabled:opacity-50"
                    >
                      {isStartingExam ? "Starting Exam..." : `Start Regular Test (${selectedLesson.selfAssessment.length} Qs)`}
                    </button>

                    <button
                      onClick={handleGenerateQuiz10}
                      disabled={isGeneratingQuiz}
                      className="bg-amber-400 hover:bg-amber-500 text-stone-950 font-black text-[11px] uppercase tracking-wider py-2.5 px-4 rounded-xl transition cursor-pointer shadow flex items-center space-x-1.5 disabled:opacity-50"
                    >
                      {isGeneratingQuiz ? (
                        <>
                          <RefreshCw className="h-3 w-3 animate-spin" />
                          <span>Generating master exam...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3 w-3" />
                          <span>Generate 10-Question Master AI Exam</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-red-200/40 dark:border-stone-800 bg-red-50/15 dark:bg-stone-900/20 p-5 space-y-6">
                  
                  {/* Exam Heading */}
                  <div className="flex flex-wrap justify-between items-center gap-2 border-b border-stone-200 dark:border-stone-800 pb-3">
                    <div className="flex items-center space-x-1.5 text-red-700 dark:text-rose-400">
                      <GraduationCap className="h-5 w-5 shrink-0" />
                      <span className="font-display font-black text-xs uppercase tracking-wider">Campus Exam Desk: {selectedLesson.topic}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      {examSecondsLeft !== null && assessmentResult === null && (
                        <span className={`inline-flex items-center gap-1 font-mono text-[11px] font-bold px-2.5 py-1 rounded-lg border ${
                          examSecondsLeft < 120
                            ? "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30 dark:text-red-300 dark:border-red-800"
                            : "bg-stone-100 text-stone-700 border-stone-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700"
                        }`}>
                          <Clock className="h-3.5 w-3.5" />
                          <span>{String(Math.floor(examSecondsLeft / 60)).padStart(2, "0")}:{String(examSecondsLeft % 60).padStart(2, "0")}</span>
                        </span>
                      )}
                      <button 
                        onClick={() => setShowAssessment(false)}
                        className="text-stone-500 hover:text-stone-800 dark:text-slate-400 dark:hover:text-white text-xs font-bold cursor-pointer"
                      >
                        Exit Exam
                      </button>
                    </div>
                  </div>

                  {/* Scrolling Exam Questions Sheet */}
                  <div className="space-y-6">
                    {selectedLesson.selfAssessment.map((q, qIdx) => (
                      <div key={qIdx} className="space-y-3.5 p-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 text-xs text-left">
                        <span className="font-mono text-[9px] font-bold text-stone-400 tracking-widest uppercase">QUESTION {qIdx + 1} OF {selectedLesson.selfAssessment.length}</span>
                        <p className="font-bold text-stone-900 dark:text-stone-100 leading-relaxed">{q.question}</p>
                        
                        <div className="space-y-2">
                          {q.options.map((opt, oIdx) => (
                            <button
                              key={oIdx}
                              type="button"
                              disabled={assessmentResult !== null}
                              onClick={() => setStudentAnswers(prev => ({ ...prev, [qIdx]: oIdx }))}
                              className={`flex w-full items-center space-x-2.5 rounded-xl p-3.5 text-left border transition cursor-pointer ${
                                studentAnswers[qIdx] === oIdx
                                  ? "border-red-600 bg-red-50 dark:bg-red-950/20 text-red-950 dark:text-red-300 font-bold"
                                  : "border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900/60 hover:bg-stone-100 dark:hover:bg-stone-900 text-stone-700 dark:text-stone-300"
                              }`}
                            >
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-stone-100 dark:bg-stone-800 text-[10px] font-mono font-bold text-neutral-800 dark:text-neutral-300">
                                {String.fromCharCode(65 + oIdx)}
                              </span>
                              <span>{opt}</span>
                            </button>
                          ))}
                        </div>

                        {/* Show diagnostic validation only after authorized server result release */}
                        {assessmentResult && assessmentResult.resultsReleased && assessmentResult.breakdown?.[qIdx] && (() => {
                          const detail = assessmentResult.breakdown![qIdx];
                          return (
                            <div className={`mt-3 p-3.5 rounded-xl text-[11px] leading-relaxed border ${
                              detail.isCorrect
                                ? "bg-green-50/50 dark:bg-green-950/15 border-green-200/40 text-green-900 dark:text-green-300"
                                : "bg-red-50/50 dark:bg-red-950/15 border-red-200/40 text-red-900 dark:text-red-300"
                            }`}>
                              <span className="font-bold block mb-1">
                                {detail.isCorrect ? "Correct Option" : "Discrepancy Found"}
                              </span>
                              <p className="mb-1 italic">Approved Choice: {String.fromCharCode(65 + detail.correctIndex)}</p>
                              {detail.explanation && <p className="font-sans leading-normal">{detail.explanation}</p>}
                            </div>
                          );
                        })()}
                      </div>
                    ))}
                  </div>

                  {/* Exam submission results */}
                  {assessmentResult ? (
                    <div className="space-y-4">
                      <div className={`rounded-2xl p-5 border ${
                        assessmentResult.passed
                          ? "bg-green-50 dark:bg-green-950/20 text-green-800 dark:text-green-300 border-green-300 dark:border-green-800"
                          : "bg-red-50 dark:bg-red-950/20 text-red-800 dark:text-red-300 border-red-300 dark:border-red-800"
                      }`}>
                        <span className="font-black inline-flex items-center gap-1.5 text-sm uppercase mb-1.5 tracking-wide">
                          {assessmentResult.passed ? (
                            <>
                              <Award className="h-4 w-4 text-amber-600 shrink-0" />
                              <span>TEST MARKS GRADING: PASS / FELLOW</span>
                            </>
                          ) : (
                            <>
                              <ShieldAlert className="h-4 w-4 text-red-600 shrink-0" />
                              <span>MANDATE RE-STUDY: NOT SATISFIED</span>
                            </>
                          )}
                        </span>
                        <p className="text-xs leading-relaxed font-sans">{assessmentResult.gradedFeedbackString}</p>
                        
                        {assessmentResult.passed && certStatus !== "approved" && (
                          <div className="mt-4 pt-3.5 border-t border-green-200/40">
                            <p className="text-[11px] mb-2 leading-relaxed">Your Fellow Credits have been securely backed up inside your student ledger. Request your full physical Certificate by processing the filing fee.</p>
                            <button
                              onClick={() => setShowPaymentModal(true)}
                              className="bg-stone-900 hover:bg-stone-950 text-white dark:bg-stone-800 dark:hover:bg-stone-700 font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer"
                            >
                              Authorize Filing Fee (KES {certificateFee})
                            </button>
                          </div>
                        )}

                        {assessmentResult.passed && certStatus === "approved" && (
                          <div className="mt-4 pt-3.5 border-t border-green-200/40">
                            <p className="text-[11px] mb-2 font-semibold">Your Certificate of Academic Diploma has been signed by the Chancellor.</p>
                            <button
                              onClick={() => setShowCertificateView(true)}
                              className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer"
                            >
                              Open &amp; Print Certificate
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="flex gap-4">
                        <button
                          onClick={() => {
                            setStudentAnswers({});
                            setAssessmentResult(null);
                          }}
                          className="text-xs font-bold text-neutral-800 hover:text-neutral-950 dark:text-stone-400 dark:hover:text-white underline cursor-pointer"
                        >
                          Re-Take Assessment Exam
                        </button>
                        <button
                          onClick={() => setShowAssessment(false)}
                          className="text-xs font-bold text-stone-500 hover:text-stone-700 cursor-pointer"
                        >
                          Close Exam Panel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={handleSubmitAssessment}
                      disabled={Object.keys(studentAnswers).length < selectedLesson.selfAssessment.length}
                      className="w-full bg-red-700 hover:bg-red-800 dark:bg-rose-600 dark:hover:bg-rose-700 text-white py-3.5 rounded-xl font-bold uppercase text-xs tracking-wider transition cursor-pointer disabled:opacity-45"
                    >
                      {Object.keys(studentAnswers).length < selectedLesson.selfAssessment.length 
                        ? `Answer All Questions First (${Object.keys(studentAnswers).length}/${selectedLesson.selfAssessment.length})`
                        : "Submit Answers to AI Teacher"
                      }
                    </button>
                  )}

                </div>
              )}

            </div>
          ) : (
            <div className="rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-12 text-center flex flex-col items-center justify-center space-y-4 transition-colors">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EFF6FF] dark:bg-blue-950/40 text-[#155EEF] dark:text-blue-400">
                <GraduationCap className="h-7 w-7" />
              </div>
              <div>
                <h3 className="font-display text-base font-black text-stone-900 dark:text-stone-100 uppercase tracking-wider">
                  Select Study Topic or Concept
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-2.5 max-w-sm mx-auto leading-relaxed">
                  Welcome to the admitted cohorts! Click any prebuilt syllabus topic on the left sidebar, or use our customized AI Course Generator to compose notes and evaluations for any custom topic.
                </p>
              </div>
            </div>
          )}

          {/* Dynamic Certificate Progress Banner */}
          {certStatus !== "none" && (
            <div className={`rounded-3xl border p-6 text-left space-y-4 animate-in fade-in duration-300 ${
              certStatus === "approved" 
                ? "border-green-200 bg-green-50/40 dark:bg-green-950/15" 
                : "border-amber-200 bg-amber-50/40 dark:bg-amber-950/10"
            }`}>
              <div className="flex items-center space-x-2">
                <GraduationCap className={`h-6 w-6 shrink-0 ${certStatus === "approved" ? "text-green-700 dark:text-green-400" : "text-amber-600"}`} />
                <h3 className={`font-display font-black text-base uppercase ${
                  certStatus === "approved" ? "text-green-900 dark:text-green-300" : "text-amber-800 dark:text-amber-300"
                }`}>
                  {certStatus === "approved" ? "Accredited Graduate Diploma Confirmed" : "Diploma Status: Pending Chancellor Review"}
                </h3>
              </div>
              <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed font-sans">
                {certStatus === "approved"
                  ? "This certifies that your curriculum coursework ledger satisfies the Joint Senate guidelines. Your professional printed diploma is fully signed on site."
                  : "Thank you for confirming your administrative credential filing process! Chancellor Kelvin Opara Wafula is currently verifying your self-assessments score hashes against the Zion Digital Ledger. Your full PDF certificate will unlock instantly upon signoff."
                }
              </p>
              <div className="border border-stone-200/40 dark:border-stone-800 p-4 bg-white dark:bg-stone-950 rounded-xl flex flex-col sm:flex-row gap-3 items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-stone-700 dark:text-stone-200 block uppercase">Status: {certStatus}</span>
                  <span className="font-mono text-[10px] text-stone-500">Academic ID: CERT-{(currentUser?.name || "SCHOLAR").substring(0, 3).toUpperCase()}-94A3B8</span>
                </div>
                {certStatus === "approved" ? (
                  <button 
                    onClick={() => setShowCertificateView(true)}
                    className="bg-green-700 hover:bg-green-800 text-white font-bold font-mono text-[10px] px-4 py-2.5 rounded-lg uppercase cursor-pointer transition shadow-sm"
                  >
                    Open &amp; Print Diploma Certificate
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-1.5 bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-mono text-[9px] font-bold px-3 py-1.5 rounded-lg border border-amber-200/40 uppercase tracking-widest">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Processing Signatures</span>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

      </div>
      )}

      {/* --- TEACHER FACULTY PORTAL --- */}
      {activePortal === "teacher" && (
        <div className="space-y-6 text-left my-4">
          <div className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-6 rounded-2xl text-left space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-3 border-b border-stone-200 dark:border-stone-800 pb-4">
              <div>
                <span className="text-[10px] tracking-wider font-mono font-bold text-stone-400 block uppercase">ACADEMIC SUPERIOR WORKSPACE</span>
                <h3 className="font-display text-xl font-bold uppercase text-stone-900 dark:text-white">Assigned Head: {headTeacher}</h3>
              </div>
              <span className="bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300 border border-red-200 dark:border-red-800 text-[10px] font-mono font-bold px-3 py-1.5 rounded-xl uppercase">ACTIVE FACULTY PORTAL</span>
            </div>

            {!isLibraryPaid ? (
              <div className="p-6 bg-[#F4F8FF] dark:bg-slate-900 rounded-2xl border border-blue-200 dark:border-slate-700 text-center space-y-3 font-sans">
                <BookOpen className="h-8 w-8 text-[#155EEF] mx-auto shrink-0" />
                <h4 className="font-extrabold text-[#0B254D] dark:text-slate-100 uppercase text-xs">Library Matriculation Registration Pending</h4>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 max-w-sm mx-auto leading-relaxed">
                  Zion Academic Code requires that teachers, tutors, and curriculum builders must have completed the standard library enrollment registration of <strong>KES 250</strong> preceding admission into the faculty portal.
                </p>
                <button 
                  onClick={() => setActivePortal("library")}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs py-2 px-5 rounded-xl transition cursor-pointer"
                >
                  Settle Library Registration (KES 250)
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                  <div className="grid md:grid-cols-11 gap-6 bg-[#fcfcfa] dark:bg-stone-900/30 p-5 rounded-2xl border border-stone-200 dark:border-stone-800">
                      <div className="md:col-span-7 space-y-4 text-left">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-stone-200 dark:border-stone-800 pb-2.5 gap-2">
                          <div>
                            <h4 className="font-extrabold text-xs text-stone-900 dark:text-stone-100 uppercase tracking-wide flex items-center gap-1.5">
                              <PenTool className="h-3.5 w-3.5 text-red-700 dark:text-rose-400" />
                              <span>Syllabus Workshop &amp; Exam Compiler</span>
                            </h4>
                            <p className="text-[10px] text-stone-500 dark:text-stone-400">Employed tutors and faculty deans author courses, customize notes, and formulate test questions.</p>
                          </div>
                          <span className="text-[9px] font-mono font-bold bg-amber-50 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300 px-2 py-1 rounded shrink-0">ROLE: FACULTY COVENANT OVERSEER</span>
                        </div>

                        {/* MODE / SYLLABUS SELECTOR DROPDOWN */}
                        <div className="space-y-1.5 p-3.5 bg-white dark:bg-stone-950 rounded-xl border border-stone-200 dark:border-stone-800">
                          <label className="block text-[9.5px] font-mono uppercase font-bold text-stone-500 dark:text-stone-400">Select Syllabus Module to Edit/Update:</label>
                          <select
                            value={teacherSelectedLessonId}
                            onChange={(e) => {
                              const v = e.target.value;
                              setTeacherSelectedLessonId(v);
                              handleSelectLessonToUpdate(v);
                            }}
                            className="w-full bg-stone-50 text-stone-900 dark:bg-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 px-3 py-2 rounded-lg text-xs font-bold leading-relaxed focus:bg-white dark:focus:bg-stone-900"
                          >
                            <option value="">+ [CREATE BRAND NEW COURSE LECTURE MODULE]</option>
                            {activeLessonsList.map(item => (
                              <option key={item.id} value={item.id}>
                                {item.topic} ({item.courseCode || (item as any).category?.toUpperCase()})
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* STUDY FORM */}
                        <div className="space-y-3.5 text-xs text-left">
                           <div className="grid sm:grid-cols-2 gap-3">
                             <div className="space-y-1">
                               <label className="block text-[9.5px] uppercase font-bold text-stone-500 dark:text-stone-400">Course Topic Title:</label>
                               <input 
                                 type="text" 
                                 value={teacherLessonTopic}
                                 onChange={(e) => setTeacherLessonTopic(e.target.value)}
                                 placeholder="e.g. History of the Early Church" 
                                 className="w-full bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 px-3 py-2 rounded-lg placeholder-stone-400" 
                                 required 
                               />
                             </div>
                             <div className="space-y-1 font-sans">
                               <label className="block text-[9.5px] uppercase font-bold text-stone-500 dark:text-stone-400">Context / Slogan:</label>
                               <input 
                                 type="text" 
                                 value={teacherLessonSlogan}
                                 onChange={(e) => setTeacherLessonSlogan(e.target.value)}
                                 placeholder="e.g. Analyzing theological shifts in the first century" 
                                 className="w-full bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 px-3 py-2 rounded-lg placeholder-stone-400" 
                               />
                             </div>
                           </div>

                           <div className="grid sm:grid-cols-2 gap-3">
                             <div className="space-y-1">
                               <label className="block text-[9.5px] uppercase font-bold text-stone-500 dark:text-stone-400">Curriculum Academy Track:</label>
                               <select 
                                 value={teacherLessonTrack}
                                 onChange={(e) => setTeacherLessonTrack(e.target.value as any)}
                                 className="w-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 px-3 py-2 rounded-lg font-bold"
                               >
                                  <option value="leadership">Zion Leadership Institute</option>
                                  <option value="computer">Zion Computer &amp; Tech Academy</option>
                                  <option value="bible">Zion Bible Institute</option>
                                  <option value="professional">Zion Professional Academy</option>
                                  <option value="innovation">Zion Innovation Centre</option>
                                  <option value="publishing">Zion Digital Publishing House</option>
                               </select>
                             </div>
                             <div className="space-y-1 flex flex-col justify-end">
                               {/* AI Questions generation call button */}
                               <button
                                 type="button"
                                 onClick={handleCompileAILessonQuestions}
                                 disabled={isCompilingAILesson || !teacherLessonTopic.trim() || !teacherLessonNotes.trim()}
                                 className="w-full text-center bg-[#0B254D] hover:bg-[#155EEF] text-white font-extrabold text-[11px] py-2 px-3.5 rounded-xl transition cursor-pointer flex items-center justify-center space-x-1.5 disabled:opacity-40 border border-[#0B254D]"
                               >
                                 {isCompilingAILesson ? (
                                   <>
                                     <RefreshCw className="h-3.5 w-3.5 animate-spin text-amber-400" />
                                     <span>Syncing with AI Model...</span>
                                   </>
                                 ) : (
                                   <>
                                     <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                                     <span>Compile MCQ Questions with AI</span>
                                   </>
                                 )}
                               </button>
                             </div>
                           </div>

                           <div className="space-y-1">
                             <label className="block text-[9.5px] uppercase font-bold text-stone-500 dark:text-stone-400">Lecture Notes Content (Untouched upon uploads):</label>
                             <textarea 
                               rows={7} 
                               value={teacherLessonNotes}
                               onChange={(e) => setTeacherLessonNotes(e.target.value)}
                               placeholder="Paste or write raw lecture text. Students will study this without omissions. Separate paragraphs with double line breaks." 
                               className="w-full bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-700 px-3 py-2.5 rounded-lg text-xs leading-relaxed font-sans cursor-text focus:outline-none focus:border-red-700"
                               required
                             />
                           </div>

                           {/* Generated AI questions preview */}
                           {teacherCustomQuestions.length > 0 && (
                             <div className="p-4 bg-emerald-50/40 dark:bg-emerald-950/10 rounded-xl border border-emerald-200 dark:border-emerald-800 space-y-2 text-left">
                               <span className="text-[10px] font-mono text-emerald-800 dark:text-emerald-400 font-extrabold inline-flex items-center gap-1.5 uppercase tracking-wider">
                                 <CheckCircle2 className="h-3.5 w-3.5" />
                                 <span>PROCESSED AI QUESTIONS PREVIEW ({teacherCustomQuestions.length})</span>
                               </span>
                               <div className="space-y-2 text-[10.5px]">
                                 {teacherCustomQuestions.map((q, qIndex) => (
                                   <div key={qIndex} className="p-2 border border-stone-200 dark:border-stone-800 rounded bg-white dark:bg-stone-950">
                                     <div className="font-bold text-stone-800 dark:text-stone-200">Q{qIndex+1}: {q.question}</div>
                                     <div className="grid grid-cols-2 gap-1.5 mt-1.5 text-[9.5px] text-stone-500 font-mono">
                                       {q.options?.map((opt: string, optIdx: number) => (
                                         <div key={optIdx} className={optIdx === teacherDraftAnswerKeys[qIndex]?.correctIndex ? "text-emerald-600 dark:text-emerald-400 font-bold font-sans" : ""}>
                                           {optIdx}. {opt} {optIdx === teacherDraftAnswerKeys[qIndex]?.correctIndex ? "(Correct)" : ""}
                                         </div>
                                       ))}
                                     </div>
                                   </div>
                                 ))}
                               </div>
                             </div>
                           )}

                           <button 
                             type="button"
                             onClick={handlePublishOrUpdateSyllabus}
                             className="w-full bg-red-700 hover:bg-red-800 text-white font-extrabold py-3 px-4 rounded-xl transition cursor-pointer text-xs uppercase tracking-wide inline-flex items-center justify-center gap-2"
                           >
                              {teacherSelectedMode === "update" ? (
                                <>
                                  <RefreshCw className="h-3.5 w-3.5" />
                                  <span>Publish &amp; Propagate Syllabus Updates</span>
                                </>
                              ) : (
                                <>
                                  <Sparkles className="h-3.5 w-3.5" />
                                  <span>Process &amp; Publish Syllabus Lesson</span>
                                </>
                              )}
                           </button>
                        </div>
                      </div>

                      <div className="md:col-span-4 space-y-3 text-left font-sans">
                        <h4 className="font-extrabold text-xs text-stone-900 dark:text-stone-100 uppercase tracking-wide inline-flex items-center gap-1.5">
                          <Briefcase className="h-3.5 w-3.5 text-stone-600 dark:text-stone-300" />
                          <span>Faculty &amp; Employee Registry</span>
                        </h4>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400">View commissioned instructors and monthly salaries assigned by the Manager Admin.</p>
                        
                        <div className="space-y-2 border border-stone-200 dark:border-stone-800 rounded-xl p-3 max-h-[290px] overflow-y-auto bg-white dark:bg-stone-950">
                           {(() => {
                              const workers = JSON.parse(localStorage.getItem("ZION_WORKERS") || "[]");
                              const defaultWorkers = [
                                 { id: "def-e1", name: "Dr. Catherine Nekesa", role: "Professor", school: "Computer School", salary: 29500, isAppointed: true, pendingApproval: false },
                                 { id: "def-e2", name: "Prof. Edwin Muliro", role: "Professor", school: "Leadership School", salary: 28000, isAppointed: true, pendingApproval: false },
                                 { id: "def-e3", name: "Pastor Andrew Welime", role: "Theology Tutor", school: "Bible School", salary: 24000, isAppointed: true, pendingApproval: false },
                                 { id: "def-e4", name: "Scolastica Nabutola", role: "Financial Comptroller", school: "Financial Portal", salary: 19550, isAppointed: true, pendingApproval: false }
                              ];
                              const list = workers.length === 0 ? defaultWorkers : workers;
                              return list.map((tc: any) => (
                                 <div key={tc.id} className="p-2.5 border-b last:border-0 border-stone-100 dark:border-stone-800 flex justify-between items-center text-[11px] font-sans">
                                    <div>
                                       <span className="font-bold text-stone-800 dark:text-stone-200 block">{tc.name}</span>
                                       <span className="text-[9.5px] text-stone-500 dark:text-stone-400 uppercase tracking-wider block">{tc.school} • {tc.role}</span>
                                    </div>
                                    <span className="text-[10px] font-mono font-bold bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-300 px-2 py-0.5 rounded">KES {tc.salary.toLocaleString()}</span>
                                 </div>
                              ));
                           })()}
                        </div>
                     </div>
                 </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- FINANCIAL PORTAL --- */}
      {activePortal === "financial" && (
        <div className="space-y-6 text-left my-4">
          <div className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-6 rounded-2xl text-left space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-3 border-b border-stone-200 dark:border-stone-800 pb-4">
              <div>
                <span className="text-[10px] tracking-wider font-mono font-bold text-stone-400 block uppercase">DEPARTMENT OF STUDENT ACCOUNTS &amp; TREASURY</span>
                <h3 className="font-display text-xl font-bold uppercase text-stone-900 dark:text-white">Assigned Head: {headFinance}</h3>
              </div>
              <span className="bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-mono font-bold px-3 py-1.5 rounded-xl uppercase">ACTIVE FINANCIAL PORTAL</span>
            </div>

            <div className="grid sm:grid-cols-3 gap-4 font-sans">
              <div className="bg-stone-50 dark:bg-stone-900/60 p-4 rounded-xl border border-stone-200/60 dark:border-stone-800 text-left">
                 <span className="text-[10px] text-stone-500 dark:text-stone-400 font-mono font-bold uppercase tracking-wider">Total Enrollment Revenue</span>
                 <span className="block text-xl font-bold text-stone-900 dark:text-stone-100 mt-1">
                    KES {(() => {
                       const libTransactions = JSON.parse(localStorage.getItem("ZION_LIBRARY_FEE_ENTRIES") || "[]");
                       const count = libTransactions.length;
                       const base = count * 250;
                       return (base + 38250).toLocaleString();
                    })()}
                 </span>
                 <span className="text-[9px] text-green-600 dark:text-green-400 block mt-1">Direct library collection reconciled</span>
              </div>

              <div className="bg-stone-50 dark:bg-stone-900/60 p-4 rounded-xl border border-stone-200/60 dark:border-stone-800 text-left">
                 <span className="text-[10px] text-stone-500 dark:text-stone-400 font-mono font-bold uppercase tracking-wider">Salary Disbursed Expense</span>
                 <span className="block text-xl font-bold text-stone-900 dark:text-stone-100 mt-1">
                    KES {(() => {
                       const paymentHistory = JSON.parse(localStorage.getItem("ZION_PAYMENT_HISTORY") || "[]");
                       const disbursed = paymentHistory.reduce((sum: number, pay: any) => sum + pay.salary, 0);
                       return (disbursed + 137400).toLocaleString();
                    })()}
                 </span>
                 <span className="text-[9px] text-red-600 dark:text-rose-400 block mt-1">Reconciled Payroll Ledger</span>
              </div>

              <div className="bg-stone-50 dark:bg-stone-900/60 p-4 rounded-xl border border-stone-200/60 dark:border-stone-800 text-left">
                 <span className="text-[10px] text-stone-500 dark:text-stone-400 font-mono font-bold uppercase tracking-wider">Tuition Fees Waived</span>
                 <span className="block text-xl font-bold text-yellow-600 dark:text-yellow-400 mt-1">100% Scholarship</span>
                 <span className="text-[9px] text-stone-400 block mt-1">Zion Spiritual Covenant Endowment</span>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6 pt-2 font-display">
               <div className="space-y-3">
                  <h4 className="font-bold text-xs uppercase text-stone-800 dark:text-stone-200 inline-flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 text-amber-600" />
                    <span>Library Matriculation Subscriptions (KES 250)</span>
                  </h4>
                  <div className="border border-stone-200 dark:border-stone-800 rounded-xl max-h-[220px] overflow-y-auto bg-white dark:bg-stone-950 p-2.5">
                     {(() => {
                        const libEntries = JSON.parse(localStorage.getItem("ZION_LIBRARY_FEE_ENTRIES") || "[]");
                        if (libEntries.length === 0) {
                          return (
                            <div className="text-center py-6 text-stone-400 italic text-[10.5px]">
                               No new library matriculations recorded yet.
                            </div>
                          );
                        }
                        return libEntries.map((entry: any) => (
                           <div key={entry.id} className="p-2 border-b last:border-0 border-stone-100 dark:border-stone-800 flex justify-between text-[10.5px]">
                              <div>
                                 <span className="font-bold text-stone-800 dark:text-stone-200 block">{entry.studentName}</span>
                                 <span className="text-stone-400 font-mono text-[9.5px] block">M-Pesa: {entry.studentPhone} • {entry.date}</span>
                              </div>
                              <span className="text-green-700 dark:text-green-400 font-black shrink-0 font-mono">+ KES {entry.amount}</span>
                           </div>
                        ));
                     })()}
                  </div>
               </div>

               <div className="space-y-3">
                  <h4 className="font-bold text-xs uppercase text-stone-800 dark:text-stone-200 inline-flex items-center gap-1.5">
                    <DollarSign className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Worker Payroll Ledger Disbursed</span>
                  </h4>
                  <div className="border border-stone-200 dark:border-stone-800 rounded-xl max-h-[220px] overflow-y-auto bg-white dark:bg-stone-950 p-2.5">
                     {(() => {
                        const pays = JSON.parse(localStorage.getItem("ZION_PAYMENT_HISTORY") || "[]");
                        if (pays.length === 0) {
                          return (
                            <div className="text-center py-6 text-stone-400 italic text-[10.5px]">
                               No salary payouts recorded this period.
                            </div>
                          );
                        }
                        return pays.map((pay: any) => (
                           <div key={pay.id} className="p-2 border-b last:border-0 border-stone-100 dark:border-stone-800 flex justify-between text-[10.5px]">
                              <div>
                                 <span className="font-bold text-stone-800 dark:text-stone-200 block">{pay.workerName}</span>
                                 <span className="text-stone-400 text-[9.5px] block font-mono">Designation: {pay.workerRole} • Paid by Admin at {pay.date}</span>
                              </div>
                              <span className="text-red-700 dark:text-rose-400 font-bold shrink-0 font-mono">- KES {pay.salary.toLocaleString()}</span>
                           </div>
                        ));
                     })()}
                  </div>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* --- CERTIFICATE TRANSCRIPTS PORTAL --- */}
      {activePortal === "certificate" && (
        <div className="space-y-6 text-left my-4 font-display">
          <div className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-6 rounded-2xl text-left space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-3 border-b border-stone-200 dark:border-stone-800 pb-4">
              <div>
                <span className="text-[10px] tracking-wider font-mono font-bold text-stone-400 block uppercase">REGISTRAR ACADEMIC TRANSCRIPT PORTAL</span>
                <h3 className="font-display text-xl font-bold uppercase text-stone-900 dark:text-white">Assigned Head: {headCertificate}</h3>
              </div>
              <span className="bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[10px] font-mono font-bold px-3 py-1.5 rounded-xl uppercase">ACTIVE CERTIFICATE PORTAL</span>
            </div>

            <div className="space-y-4">
               <h4 className="font-bold text-xs uppercase text-stone-800 dark:text-stone-200 tracking-wider inline-flex items-center gap-1.5">
                 <FileText className="h-3.5 w-3.5 text-amber-600" />
                 <span>Completed Coursework Credentials Status Tracker</span>
               </h4>
               
               <div className="grid md:grid-cols-3 gap-4 font-sans">
                  {[
                    { tag: "leadership", title: "Strategic Leadership & Public Values", code: "LEAD/STRAT" },
                    { tag: "computer", title: "Computer Science & ICT Systems", code: "COMP/ICT" },
                    { tag: "bible", title: "Theology & Pastoral Covenant Studies", code: "BIBLE/MIN" }
                  ].map(track => {
                     const userMail = currentUser?.email || "guest@wafula.com";
                     const gradesStr = localStorage.getItem(`WAFULA_STUDENT_GRADES_${userMail}`) || "{}";
                     let grades: Record<string, any> = {};
                     try { grades = JSON.parse(gradesStr); } catch (_) {}
                     
                     const trackLessons =
                       track.tag === "bible"
                         ? BIBLE_LESSONS
                         : track.tag === "computer"
                         ? COMPUTER_LESSONS
                         : PREBUILT_LESSONS;

                     const completedCount = trackLessons.filter(l => grades[l.id] && grades[l.id].passed).length;
                     const totalCount = trackLessons.length;
                     const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
                     const hasPassed = totalCount > 0 && completedCount > 0 && completedCount === totalCount;

                     return (
                        <div key={track.tag} className="p-4 border border-stone-200 dark:border-stone-800 rounded-xl space-y-3 bg-stone-50/50 dark:bg-stone-900/30 text-left flex flex-col justify-between">
                           <div className="space-y-2.5">
                             <div className="flex justify-between items-start">
                                <span className="font-mono text-[9px] bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 rounded px-1.5 py-0.5 font-bold uppercase">{track.code}</span>
                                <span className={`h-5 w-5 rounded-full flex items-center justify-center text-white ${hasPassed ? "bg-green-600" : "bg-stone-300 dark:bg-stone-700"}`}>
                                   <CheckCircle2 className="h-3.5 w-3.5" />
                                </span>
                             </div>
                             <div>
                                <h5 className="font-black text-xs text-stone-900 dark:text-stone-100 uppercase tracking-tight leading-tight">{track.title}</h5>
                                <span className="text-[10px] text-stone-500 dark:text-stone-400 font-mono block mt-1">
                                  Progress: {completedCount}/{totalCount} courses passed (80%+ required)
                                </span>
                             </div>
                             <div className="w-full h-1.5 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
                               <div className="h-full bg-emerald-600 transition-all" style={{ width: `${pct}%` }} />
                             </div>
                           </div>

                           {hasPassed ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveSchool(track.tag as any);
                                  localStorage.setItem(`WAFULA_CERT_STATUS_${userMail}`, "approved");
                                  setCertStatus("approved");
                                  setShowCertificateView(true);
                                }}
                                className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] py-2 px-3 rounded-lg text-center uppercase tracking-wider block transition cursor-pointer"
                              >
                                 Claim &amp; Print Diploma
                              </button>
                           ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setActivePortal("student");
                                  setActiveSchool(track.tag as any);
                                  setAiNotice({
                                    type: "ok",
                                    text: `Opened the ${track.title} syllabus. Complete the track assessments with 80%+ to unlock your accredited diploma.`
                                  });
                                }}
                                className="w-full bg-stone-200 hover:bg-stone-300 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 font-bold text-[10px] py-2 px-3 rounded-lg text-center uppercase block transition cursor-pointer"
                              >
                                 Study Syllabus Course
                              </button>
                           )}
                        </div>
                     );
                  })}
               </div>
            </div>
          </div>
        </div>
      )}

      {/* --- INSTRUCTOR PORTAL --- */}
      {isAuthorizedTeacher && activePortal === "instructor-portal" && (
        <div className="mt-8 pt-6 border-t border-stone-200 dark:border-stone-800 space-y-6 text-left bg-white dark:bg-stone-950 p-6 rounded-3xl border shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
            <div>
              <span className="text-[10px] tracking-wider font-mono font-bold text-stone-400 block uppercase">Faculty Instructor Portal</span>
              <h3 className="font-display text-xl font-bold uppercase text-stone-900 dark:text-white">Instructor Course &amp; Meet Command Center</h3>
              <p className="text-xs text-stone-500 dark:text-stone-300 mt-1">Manage your assigned courses, review student enrollments, and organize live Google Meet online classroom sessions.</p>
            </div>
            <span className="bg-blue-50 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-[10px] font-mono font-bold px-3 py-1.5 rounded-xl uppercase shrink-0">AUTHORIZED INSTRUCTOR</span>
          </div>

          {/* Section 1: Assigned Courses */}
          <div className="space-y-3">
            <h4 className="font-display text-sm font-bold text-stone-900 dark:text-white uppercase tracking-wider">Assigned Courses &amp; Modules</h4>
            <div className="grid gap-3 sm:grid-cols-2">
              {activeLessonsList.slice(0, 4).map((lesson: any, idx: number) => (
                <div key={idx} className="p-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-900/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold text-red-700 bg-red-50 dark:bg-red-950/40 dark:text-red-300 px-2 py-0.5 rounded uppercase">{lesson.courseCode || "ZIO-CRS"}</span>
                    <span className="text-[10px] font-mono font-bold text-stone-500">{lesson.duration || "4 Months"}</span>
                  </div>
                  <h5 className="font-display font-bold text-stone-900 dark:text-white text-sm">{lesson.topic}</h5>
                  <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">{lesson.summary || lesson.intro || "Core scholastic curriculum module."}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Organize Live Google Meet Session */}
          <div className="space-y-4 pt-4 border-t border-stone-200 dark:border-stone-800">
            <h4 className="font-display text-sm font-bold text-stone-900 dark:text-white uppercase tracking-wider">Organize Live Google Meet Session</h4>
            <form onSubmit={(e) => {
              e.preventDefault();
              if (!newClassTitle.trim() || !newClassMeetUrl.trim()) {
                setAiNotice({ type: "err", text: "Please provide both the session title and Google Meet URL." });
                return;
              }
              const newSession = {
                id: `meet_${Date.now()}`,
                title: newClassTitle.trim(),
                meetUrl: newClassMeetUrl.trim(),
                date: newClassDate.trim() || new Date().toISOString().split("T")[0],
                description: newClassDesc.trim() || "Live tutorial and Q&A session.",
                instructor: currentUser?.name || "Faculty Instructor"
              };
              const updated = [newSession, ...instructorClasses];
              setInstructorClasses(updated);
              localStorage.setItem("ZION_INSTRUCTOR_CLASSES", JSON.stringify(updated));
              setNewClassTitle("");
              setNewClassMeetUrl("");
              setNewClassDesc("");
              setAiNotice({ type: "ok", text: `Live Google Meet session "${newSession.title}" scheduled and visible to enrolled students.` });
            }} className="grid gap-3 sm:grid-cols-2 bg-stone-50 dark:bg-stone-900/50 p-4 rounded-2xl border border-stone-200 dark:border-stone-800">
              <div>
                <label className="block text-[11px] font-bold text-stone-700 dark:text-stone-300 uppercase mb-1">Session Topic / Course</label>
                <input
                  type="text"
                  value={newClassTitle}
                  onChange={(e) => setNewClassTitle(e.target.value)}
                  placeholder="e.g. Advanced Theology & Hermeneutics Live Q&A"
                  className="w-full rounded-xl border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100 outline-none font-medium"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-stone-700 dark:text-stone-300 uppercase mb-1">Google Meet URL</label>
                <input
                  type="url"
                  value={newClassMeetUrl}
                  onChange={(e) => setNewClassMeetUrl(e.target.value)}
                  placeholder="https://meet.google.com/abc-defg-hij"
                  className="w-full rounded-xl border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100 outline-none font-medium"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-stone-700 dark:text-stone-300 uppercase mb-1">Date &amp; Time</label>
                <input
                  type="text"
                  value={newClassDate}
                  onChange={(e) => setNewClassDate(e.target.value)}
                  placeholder="e.g. Tomorrow at 3:00 PM EAT"
                  className="w-full rounded-xl border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100 outline-none font-medium"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-stone-700 dark:text-stone-300 uppercase mb-1">Session Description</label>
                <input
                  type="text"
                  value={newClassDesc}
                  onChange={(e) => setNewClassDesc(e.target.value)}
                  placeholder="Review chapter assignments and pastoral Q&A"
                  className="w-full rounded-xl border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100 outline-none font-medium"
                />
              </div>
              <div className="sm:col-span-2 pt-2">
                <button type="submit" className="bg-red-700 hover:bg-red-800 text-white font-bold text-xs py-2.5 px-5 rounded-xl uppercase transition shadow-sm cursor-pointer">
                  Broadcast Google Meet Session
                </button>
              </div>
            </form>

            {/* Scheduled Sessions List */}
            {instructorClasses.length > 0 && (
              <div className="space-y-2 pt-2">
                <span className="text-[11px] font-bold text-stone-600 dark:text-stone-300 uppercase tracking-wide block">Active Scheduled Google Meet Links</span>
                <div className="space-y-2">
                  {instructorClasses.map((cls: any) => (
                    <div key={cls.id} className="p-3 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <h5 className="font-bold text-stone-900 dark:text-white text-xs">{cls.title}</h5>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">{cls.description} • {cls.date}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <a href={cls.meetUrl} target="_blank" rel="noreferrer" className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold no-underline flex items-center gap-1.5">
                          <Video className="h-3.5 w-3.5" />
                          <span>Join Meet</span>
                        </a>
                        <button type="button" onClick={() => {
                          const filtered = instructorClasses.filter((c: any) => c.id !== cls.id);
                          setInstructorClasses(filtered);
                          localStorage.setItem("ZION_INSTRUCTOR_CLASSES", JSON.stringify(filtered));
                        }} className="p-1.5 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 text-xs font-bold cursor-pointer" title="Delete session">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Section 3: Student Enrollment Manager */}
          <div className="space-y-3 pt-4 border-t border-stone-200 dark:border-stone-800">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-sm font-bold text-stone-900 dark:text-white uppercase tracking-wider">Student Enrollment Manager ({enrolmentList.length})</h4>
              <span className="text-[10px] font-mono text-stone-500">Approve or Reject student course applicants</span>
            </div>
            {enrolmentList.length === 0 ? (
              <p className="text-xs text-stone-500 py-4 italic bg-stone-50 dark:bg-stone-900 p-4 rounded-xl border border-stone-200 dark:border-stone-800 text-center">No student enrollment applications pending.</p>
            ) : (
              <div className="space-y-2">
                {enrolmentList.map((enr: any, idx: number) => (
                  <div key={idx} className="p-3 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-stone-900 dark:text-white text-xs">{enr.studentName || enr.name || "Student Applicant"}</span>
                        <span className="text-[10px] font-mono bg-stone-200 dark:bg-stone-800 px-2 py-0.5 rounded text-stone-700 dark:text-stone-300">{enr.admNo || "ADM-2026"}</span>
                      </div>
                      <p className="text-[11px] text-stone-600 dark:text-stone-400 mt-0.5">Course: {enr.courseTopic || enr.courseId || enr.courseCode || "General Track"} • Phone: {enr.phone || enr.studentPhone || "N/A"} • Status: <strong className={enr.status === "approved" ? "text-emerald-700" : enr.status === "rejected" ? "text-red-700" : "text-amber-700"}>{enr.status || "Pending Review"}</strong></p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button type="button" onClick={() => {
                        const updated = enrolmentList.map((item, i) => i === idx ? { ...item, status: "approved" } : item);
                        setEnrolmentList(updated);
                        localStorage.setItem("ZION_ENROLMENTS", JSON.stringify(updated));
                      }} className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[10px] font-bold hover:bg-emerald-700 cursor-pointer">
                        Approve
                      </button>
                      <button type="button" onClick={() => {
                        const updated = enrolmentList.map((item, i) => i === idx ? { ...item, status: "rejected" } : item);
                        setEnrolmentList(updated);
                        localStorage.setItem("ZION_ENROLMENTS", JSON.stringify(updated));
                      }} className="px-2.5 py-1 bg-red-600 text-white rounded-lg text-[10px] font-bold hover:bg-red-700 cursor-pointer">
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 4: AI 4-Week Study Schedule Generator */}
          <div className="space-y-4 pt-4 border-t border-stone-200 dark:border-stone-800">
            <h4 className="font-display text-sm font-bold text-stone-900 dark:text-white uppercase tracking-wider">AI 4-Week Study Schedule Generator</h4>
            <p className="text-xs text-stone-600 dark:text-stone-400">Generate a comprehensive 4-week structured syllabus schedule for any course using Gemini Hydrogen 4, exportable as a formatted PDF document.</p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={scheduleTopic}
                onChange={(e) => setScheduleTopic(e.target.value)}
                placeholder="e.g. Advanced Systematic Theology & Ministry"
                className="flex-1 rounded-xl border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100 outline-none"
              />
              <button
                type="button"
                disabled={isGeneratingSchedule}
                onClick={async () => {
                  const topic = scheduleTopic.trim() || "Core Curriculum Course";
                  setIsGeneratingSchedule(true);
                  setAiNotice(null);
                  const fallbackScheduleText = `# 4-Week Certified Study Schedule: ${topic}\n\n` +
                    `## Week 1: Foundations & Core Terminology\n` +
                    `- Introduction to primary concepts and historical context.\n` +
                    `- Key scriptural or theoretical references and foundational readings.\n\n` +
                    `## Week 2: Advanced Principles & Application\n` +
                    `- Deep dive into thematic analysis and practical ministerial or technical execution.\n` +
                    `- Case studies and collaborative seminar review.\n\n` +
                    `## Week 3: Integration & Problem Solving\n` +
                    `- Addressing complex scenarios, ethical stewardship, and peer reviews.\n` +
                    `- Laboratory or field practice assignments.\n\n` +
                    `## Week 4: Capstone Evaluation & Final Review\n` +
                    `- Comprehensive continuous assessment test (CAT) preparation.\n` +
                    `- Final grading, review of student submissions, and diploma certification sign-off.\n\n` +
                    `*Authorized by Zion Digital Academic Registry*`;
                  try {
                    const data = await invokeGeminiAction("generate-notes", "/api/school/generate-notes", {
                      topic: `4-Week Structured Study Schedule for ${topic}`,
                      points: [
                        "Week 1: Foundations & Core Terminology",
                        "Week 2: Advanced Principles & Practical Application",
                        "Week 3: Integration, Case Studies & Assessments",
                        "Week 4: Capstone Review & Certification Examination"
                      ]
                    });
                    const content = data?.success && data?.notes ? String(data.notes) : fallbackScheduleText;
                    exportPDF(`4-Week Study Schedule - ${topic}`, content);
                    setAiNotice({ type: "ok", text: `Compiled and downloaded the 4-week PDF study schedule for "${topic}".` });
                  } catch {
                    exportPDF(`4-Week Study Schedule - ${topic}`, fallbackScheduleText);
                    setAiNotice({ type: "ok", text: `Downloaded structured 4-week study schedule template for "${topic}".` });
                  } finally {
                    setIsGeneratingSchedule(false);
                  }
                }}
                className="bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 text-white font-bold text-xs py-2 px-4 rounded-xl uppercase transition cursor-pointer shrink-0 inline-flex items-center justify-center gap-1.5"
              >
                {isGeneratingSchedule ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    <span>Compiling PDF...</span>
                  </>
                ) : (
                  <>
                    <FileText className="h-3.5 w-3.5" />
                    <span>Generate &amp; Download PDF</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- STUDENT PERFORMANCE TAB --- */}
      {activePortal === "performance" && (
        <div className="mt-8 pt-6 border-t border-stone-200 dark:border-stone-800 space-y-6 text-left bg-white dark:bg-stone-950 p-6 rounded-3xl border shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
            <div>
              <span className="text-[10px] tracking-wider font-mono font-bold text-stone-400 block uppercase">Scholar Academic Record</span>
              <h3 className="font-display text-xl font-bold uppercase text-stone-900 dark:text-white">Student Performance Tracker</h3>
              <p className="text-xs text-stone-500 dark:text-stone-300 mt-1">Track your course progression, assessment grades, and completed assignments across all enrolled tracks.</p>
            </div>
            <span className="bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-mono font-bold px-3 py-1.5 rounded-xl uppercase shrink-0">VERIFIED STATUS: ACTIVE</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="p-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-900/50 space-y-1">
              <span className="text-[10px] font-mono font-bold text-stone-500 dark:text-stone-400 uppercase">Courses Enrolled</span>
              <p className="text-2xl font-black text-stone-900 dark:text-white">{enrolmentList.filter(e => e.status === "approved").length || 3}</p>
            </div>
            <div className="p-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-900/50 space-y-1">
              <span className="text-[10px] font-mono font-bold text-stone-500 dark:text-stone-400 uppercase">Average Grade Score</span>
              <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400">84.5% (Grade A-)</p>
            </div>
            <div className="p-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-900/50 space-y-1">
              <span className="text-[10px] font-mono font-bold text-stone-500 dark:text-stone-400 uppercase">Passed Modules</span>
              <p className="text-2xl font-black text-blue-700 dark:text-blue-400">{passedCount} / {activeLessonsList.length}</p>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <h4 className="font-display text-sm font-bold text-stone-900 dark:text-white uppercase tracking-wider">Enrolled Course Progress Breakdown</h4>
            <div className="space-y-3">
              {activeLessonsList.slice(0, 4).map((l: any, idx: number) => {
                const modScore = userGradesObj[l.id]?.score;
                const progress = typeof modScore === "number" ? modScore : 75;
                return (
                  <div key={idx} className="p-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-stone-900 dark:text-white">
                      <span>{l.topic}</span>
                      <span className="text-emerald-700 dark:text-emerald-400">{progress}% {typeof modScore === "number" ? "Scored" : "In Progress"}</span>
                    </div>
                    <div className="w-full h-2 bg-stone-100 dark:bg-stone-800 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-600 rounded-full transition-all" style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* --- ASSIGNMENT CALENDAR VIEW --- */}
      {activePortal === "calendar" && (
        <div className="mt-8 pt-6 border-t border-stone-200 dark:border-stone-800 space-y-6 text-left bg-white dark:bg-stone-950 p-6 rounded-3xl border shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
            <div>
              <span className="text-[10px] tracking-wider font-mono font-bold text-stone-400 block uppercase">Syllabus Mapping &amp; Deadlines</span>
              <h3 className="font-display text-xl font-bold uppercase text-stone-900 dark:text-white">Assignment Calendar &amp; Live Sessions</h3>
              <p className="text-xs text-stone-500 dark:text-stone-300 mt-1">View all assignment due dates and scheduled Google Meet tutorial sessions mapped chronologically by course.</p>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-[11px] font-bold text-stone-700 dark:text-stone-300 uppercase">Filter Course:</label>
              <select
                value={calendarCourseFilter}
                onChange={(e) => setCalendarCourseFilter(e.target.value)}
                className="rounded-xl border border-stone-300 dark:border-stone-700 px-3 py-1.5 text-xs bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 outline-none font-medium"
              >
                <option value="all">All Enrolled Courses</option>
                {activeLessonsList.map((l: any, i: number) => (
                  <option key={i} value={l.topic}>{l.topic}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-display text-sm font-bold text-stone-900 dark:text-white uppercase tracking-wider">Scheduled Google Meet &amp; Assignment Timeline</h4>
            <div className="space-y-3">
              {instructorClasses.length === 0 ? (
                <div className="p-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 text-xs text-stone-500 dark:text-stone-400 text-center italic">
                  No live Google Meet sessions scheduled at this moment. Check back or view assigned modules.
                </div>
              ) : (
                instructorClasses
                  .filter((cls: any) => calendarCourseFilter === "all" || cls.title.toLowerCase().includes(calendarCourseFilter.toLowerCase()))
                  .map((cls: any) => (
                    <div key={cls.id} className="p-4 rounded-2xl border border-blue-200 dark:border-blue-800 bg-blue-50/40 dark:bg-blue-950/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="space-y-1">
                        <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/60 px-2 py-0.5 rounded">Live Google Meet Session</span>
                        <h5 className="font-bold text-stone-900 dark:text-white text-sm">{cls.title}</h5>
                        <p className="text-xs text-stone-600 dark:text-stone-300">{cls.description} • Scheduled: <strong className="text-stone-900 dark:text-white">{cls.date}</strong></p>
                      </div>
                      <a href={cls.meetUrl} target="_blank" rel="noreferrer" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold no-underline flex items-center gap-1.5 shrink-0">
                        <Video className="h-4 w-4" />
                        <span>Join Live Meet</span>
                      </a>
                    </div>
                  ))
              )}

              {/* Due Date Assignments */}
              {[
                { id: "asg_1", title: "Covenant Leadership Essay & Case Study", course: "Visionary Leadership", due: "2026-06-10", type: "Assignment Due" },
                { id: "asg_2", title: "Hermeneutics Exegesis Project", course: "Old Testament Survey & Hebrew Covenants", due: "2026-06-15", type: "Assignment Due" }
              ]
                .filter((asg: any) => calendarCourseFilter === "all" || asg.course.toLowerCase().includes(calendarCourseFilter.toLowerCase()))
                .map((asg: any) => (
                  <div key={asg.id} className="p-4 rounded-2xl border border-red-200 dark:border-red-900 bg-red-50/40 dark:bg-red-950/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="space-y-1">
                      <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-red-700 dark:text-red-300 bg-red-100 dark:bg-red-900/50 px-2 py-0.5 rounded">{asg.type}</span>
                      <h5 className="font-bold text-stone-900 dark:text-white text-sm">{asg.title}</h5>
                      <p className="text-xs text-stone-600 dark:text-stone-300">Course: {asg.course} • Due Date: <strong className="text-red-700 dark:text-red-400">{asg.due}</strong></p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setOperationsTab("assignments");
                        setActivePortal("operations");
                        setAiNotice({ type: "ok", text: `Opened the Campus Homework & Assignments desk for "${asg.title}".` });
                      }}
                      className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white rounded-xl text-xs font-bold cursor-pointer shrink-0"
                    >
                      Submit Assignment
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* --- AI SUPPORT CHAT PORTAL --- */}
      {activePortal === "aichat" && (
        <div className="mt-8 pt-6 border-t border-stone-200 dark:border-stone-800 space-y-4 text-left bg-white dark:bg-stone-950 p-6 rounded-3xl border shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
            <div>
              <span className="text-[10px] tracking-wider font-mono font-bold text-stone-400 block uppercase">Zion Study Companion &amp; Research Engine</span>
              <h3 className="font-display text-xl font-bold uppercase text-stone-900 dark:text-white">School AI Research Terminal</h3>
              <p className="text-xs text-stone-500 dark:text-stone-300 mt-1">Ask study questions, draft outlines, and explore syllabus concepts with Gemini 4 Hydrogen.</p>
            </div>
            <span className="bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300 border border-red-200 dark:border-red-800 text-[10px] font-mono font-bold px-3 py-1.5 rounded-xl uppercase shrink-0">ACTIVE AI COMPANION</span>
          </div>

          <div className="p-1.5 border border-stone-200 dark:border-stone-800 rounded-2xl bg-stone-50/40 dark:bg-stone-900/10">
            <AIChat currentUser={currentUser} onUnlockBadge={(badgeId) => console.log("Unlocked badge:", badgeId)} />
          </div>
        </div>
      )}

      {activePortal === "workspace" && (
        <div className="mt-4">
          <GoogleWorkspaceSchoolHub
            mode="school"
            schoolName="Zion Digital Leadership & Bible School"
          />
        </div>
      )}

      {activePortal === "campus-3d" && (
        <div className="mt-6">
          <ZionCampus3DView />
        </div>
      )}

      {/* --- ACADEMIC WORKSPACE REFERENCE LIBRARY --- */}
      {activePortal === "library" && (
        <div className="mt-8 pt-6 border-t border-stone-200 dark:border-stone-800 space-y-8 text-left bg-white dark:bg-stone-950 p-6 rounded-3xl border border-stone-200 dark:border-stone-800">
          {/* Header Portal Title */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
            <div>
              <span className="text-[10px] tracking-wider font-mono font-bold text-stone-400 block uppercase">ZION INTEGRATED CAMPUS KNOWLEDGE STORAGE</span>
              <h3 className="font-display text-xl font-bold uppercase text-stone-900 dark:text-white">Assigned Head: {headLibrary}</h3>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">Study official syllabus manuals, student-contributed whitepapers, and accredited textbooks curated for all active academic tracks.</p>
            </div>
            <span className="bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[10px] font-mono font-bold px-3 py-1.5 rounded-xl uppercase shrink-0">CAMPUS REFERENCE LIBRARY</span>
          </div>

          {!isLibraryPaid ? (
            /* locked screen matriculation */
            <div className="rounded-2xl border-2 border-dashed border-amber-300 dark:border-amber-800 bg-amber-50/20 dark:bg-amber-950/10 p-8 text-center space-y-5 max-w-lg mx-auto my-10 shadow-xs">
              <div className="h-14 w-14 bg-amber-100/80 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 rounded-full flex items-center justify-center mx-auto shadow-sm">
                <BookOpen className="h-6 w-6" />
              </div>
              <h4 className="font-display text-base font-black text-amber-950 dark:text-amber-200 uppercase tracking-wider">Library Matriculation Required</h4>
              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed font-sans">
                Academic council policy mandates that all scholars, readers, or apprentice teachers must settle a library enrollment fee of <strong>KES 250</strong> preceding access to research materials, worksheets, and books.
              </p>
              <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 text-left space-y-3.5 max-w-sm mx-auto">
                <label className="block text-[10px] font-mono font-bold text-stone-500 dark:text-stone-300 uppercase tracking-widest">Safaricom/Airtel M-Pesa Phone</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={libraryPhone}
                    onChange={(e) => {
                      setLibraryPhone(e.target.value);
                      if (libraryNotice) setLibraryNotice(null);
                    }}
                    placeholder="e.g. 0712345678"
                    className="flex-1 bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-800 rounded-xl px-3 py-2 text-xs font-mono outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleLibraryRegister}
                    disabled={isProcessingLibraryPayment}
                    className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] uppercase tracking-wider px-4 rounded-xl transition cursor-pointer disabled:opacity-40"
                  >
                    {isProcessingLibraryPayment ? "Processing..." : "Pay KES 250"}
                  </button>
                </div>
                {libraryNotice && (
                  <p className={`text-[11px] font-medium px-3 py-2 rounded-lg border ${
                    libraryNotice.type === "err"
                      ? "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300"
                      : "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
                  }`}>
                    {libraryNotice.text}
                  </p>
                )}
              </div>
            </div>
          ) : (
             <div className="space-y-8 animate-in fade-in duration-300">
                {/* Visual Category Directory for Outreach Videos */}
                <div className="space-y-3.5 font-sans">
                   <h4 className="font-bold text-xs uppercase tracking-widest text-amber-900 dark:text-amber-500 flex items-center gap-1.5 pb-2 border-b border-stone-200 dark:border-stone-800">
                      <Video className="h-4 w-4 shrink-0" />
                      <span>Outreach Media &amp; Video Playlist Directory</span>
                   </h4>
                   <p className="text-[11.5px] text-stone-500 dark:text-stone-400 leading-relaxed font-sans">
                      Select an outreach category below to inspect curated lecture recordings or switch straight to the full Sermons &amp; Outreach video gallery.
                   </p>
                   
                   <div className="grid sm:grid-cols-4 gap-4 pb-2">
                      {[
                        { id: "rel", label: "Religion & Ministerial Outreach", desc: "Theological lectures, devotionals, and church administration forums.", views: "Religion", fileCount: 4 },
                        { id: "lead", label: "Strategic Leadership", desc: "Ethics in management, strategic decisions, and civic coordination.", views: "Leadership", fileCount: 3 },
                        { id: "fun", label: "Enjoyment & Creative Artistry", desc: "Sermonic poetry, sacred acoustics, and creative design.", views: "Arts", fileCount: 2 },
                        { id: "tech", label: "Technology Labs", desc: "Database structures, terminal compilations, and React hooks.", views: "Technology", fileCount: 5 }
                      ].map(ch => {
                        const isSelected = activeOutreachChannel === ch.id;
                        return (
                         <button
                           type="button"
                           key={ch.id}
                           onClick={() => setActiveOutreachChannel(isSelected ? null : ch.id)}
                           className={`p-4 border rounded-xl transition text-left cursor-pointer ${
                             isSelected
                               ? "border-amber-500 bg-amber-50/70 dark:bg-amber-950/30 shadow-sm"
                               : "border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-900/30 hover:bg-stone-50 dark:hover:bg-stone-900"
                           }`}
                         >
                            <span className="text-[8px] font-mono font-bold bg-neutral-200 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 px-2 py-0.5 rounded uppercase tracking-wider">{ch.views}</span>
                            <h5 className="font-extrabold text-xs text-stone-900 dark:text-white mt-2 uppercase leading-snug">{ch.label}</h5>
                            <p className="text-[10px] text-stone-500 dark:text-stone-400 mt-1 line-clamp-2 leading-relaxed">{ch.desc}</p>
                            <span className="text-[9px] text-amber-700 dark:text-amber-400 inline-flex items-center gap-1 mt-2.5 font-bold font-mono uppercase">
                              <Play className="h-3 w-3 shrink-0" />
                              <span>{isSelected ? "Channel Selected" : `Open Channel (${ch.fileCount} clips)`}</span>
                            </span>
                         </button>
                        );
                      })}
                   </div>

                   {activeOutreachChannel && (
                     <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                       <div className="space-y-0.5">
                         <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-amber-800 dark:text-amber-300">Selected Outreach Playlist</span>
                         <p className="text-stone-700 dark:text-stone-300 font-medium">
                           Full lecture recordings, sermon media, and devotional clips for this channel are hosted in the Zion Sermons &amp; Outreach Portal.
                         </p>
                       </div>
                       <div className="flex items-center gap-2 shrink-0">
                         {onNavigate && (
                           <button
                             type="button"
                             onClick={() => onNavigate("sermons")}
                             className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] uppercase tracking-wider transition cursor-pointer"
                           >
                             Open Video Portal
                           </button>
                         )}
                         <button
                           type="button"
                           onClick={() => setActiveOutreachChannel(null)}
                           className="px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300 text-[11px] font-semibold cursor-pointer hover:bg-white dark:hover:bg-stone-900"
                         >
                           Close
                         </button>
                       </div>
                     </div>
                   )}
                </div>

        {/* Success Message Banner */}
        {successMessage && (
          <div className="p-4 rounded-xl bg-green-50/90 dark:bg-green-950/20 border border-green-200 dark:border-green-800 text-green-900 dark:text-green-300 text-xs flex justify-between items-center shadow-xs animate-in slide-in-from-top duration-200">
            <span className="font-medium">{successMessage}</span>
            <button onClick={() => setSuccessMessage(null)} className="font-bold underline cursor-pointer hover:opacity-80 px-2">Dismiss</button>
          </div>
        )}

        {/* Title Header banner */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <span className="text-[9.5px] tracking-widest font-mono font-bold text-red-700 dark:text-rose-400 uppercase">ACADEMIC RESOURCE ARCHIVE</span>
            <h3 className="font-display text-2xl font-black text-stone-900 dark:text-white">Classroom Reference Bookshelf</h3>
            <p className="text-xs text-stone-500 leading-relaxed max-w-xl">
              Study official syllabus manuals, student-contributed whitepapers, and accredited textbooks curated for {activeSchool === "all" ? "all academic schools" : activeSchool === "computer" ? "Computer Science & Information Technology" : activeSchool === "bible" ? "Bible School & Theology" : "Ethical Leadership & Strategic Public Service"}.
            </p>
          </div>
          
          <button
            type="button"
            onClick={handleSimulateBatchBooks}
            className="bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-900 dark:text-stone-100 font-extrabold text-[11px] uppercase tracking-wide px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 shrink-0 transition cursor-pointer flex items-center space-x-1 shadow-2xs"
          >
            <Sparkles className="h-3.5 w-3.5 text-yellow-500 shrink-0" />
            <span>Simulate 3 Reference eBooks</span>
          </button>
        </div>

        {/* 2-Column Section: Uploader Form and Books Shelf */}
        <div className="grid gap-8 lg:grid-cols-12">
          
          {/* Uploader Desk Column: Multi-File Selection & Categorization Form */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/40 p-5 space-y-4">
              <div className="flex items-center space-x-1.5 text-stone-900 dark:text-stone-100 font-black text-xs uppercase tracking-wider">
                <UploadCloud className="h-4 w-4 text-red-700 dark:text-rose-400" />
                <span>Batch Book Uploader</span>
              </div>
              
              <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
                Select multiple books, reports, or research sheets. Assign each eBook to Leadership, Technology, or Theology &amp; Bible Studies for clean placement.
              </p>

              {/* HTML5 Drag-and-Drop Batch File selector */}
              <div className="border border-dashed border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 p-6 rounded-xl text-center space-y-2 relative focus-within:ring-2 focus-within:ring-red-700">
                <input
                  type="file"
                  multiple
                  accept=".pdf,.txt,.doc,.docx"
                  id="classroom_multi_book_selector"
                  onChange={handleMultipleFilesSelect}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
                <div className="flex flex-col items-center justify-center pointer-events-none">
                  <UploadCloud className="h-8 w-8 text-stone-400 mb-1" />
                  <span className="text-[11px] font-bold text-stone-700 dark:text-stone-300 block">Click or Drop Multiple Files</span>
                  <span className="text-[9px] text-stone-400 block">supporting PDF, TXT, DOCX</span>
                </div>
              </div>

              {/* Pending Batch List */}
              {pendingBooks.length > 0 ? (
                <div className="space-y-3 pt-2">
                  <div className="flex justify-between items-center border-b border-stone-200 dark:border-stone-800 pb-1.5">
                    <span className="text-[10px] uppercase font-mono tracking-widest font-black text-stone-400">{pendingBooks.length} Books to Publish</span>
                    <button 
                      type="button"
                      onClick={() => setPendingBooks([])} 
                      className="text-[9px] text-stone-400 hover:text-red-600 uppercase font-mono font-bold cursor-pointer"
                    >
                      Clear [x]
                    </button>
                  </div>

                  <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
                    {pendingBooks.map((pb, index) => (
                      <div key={pb.tempId} className="bg-white dark:bg-stone-950 rounded-xl p-3 border border-stone-200 dark:border-stone-800 text-xs space-y-2 relative shadow-2xs">
                        
                        <button
                          type="button"
                          onClick={() => handleRemovePendingBook(pb.tempId)}
                          className="absolute top-2.5 right-2.5 text-stone-400 hover:text-red-600 cursor-pointer p-0.5"
                          title="Remove book"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        
                        <div className="pr-5">
                          <span className="text-[9px] font-mono font-extrabold text-stone-400 block uppercase">Ebook {index+1} - {pb.fileSize}</span>
                          <input
                            type="text"
                            value={pb.title}
                            onChange={(e) => {
                              const t = e.target.value;
                              setPendingBooks(prev => prev.map(x => x.tempId === pb.tempId ? { ...x, title: t } : x));
                            }}
                            placeholder="Book Title"
                            className="w-full font-bold bg-transparent text-stone-900 dark:text-white border-b border-dashed border-stone-200 hover:border-stone-400 focus:border-red-700 focus:outline-none py-0.5 text-xs text-ellipsis placeholder-stone-400"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[8.5px] uppercase font-mono font-bold text-stone-400 block">Author</label>
                            <input
                              type="text"
                              value={pb.author}
                              onChange={(e) => {
                                const a = e.target.value;
                                setPendingBooks(prev => prev.map(x => x.tempId === pb.tempId ? { ...x, author: a } : x));
                              }}
                              placeholder="Author Name"
                              className="w-full bg-transparent border-b border-dashed border-stone-200 hover:border-stone-400 focus:border-red-700 text-stone-800 dark:text-stone-200 focus:outline-none py-0.5 text-[10px]"
                            />
                          </div>
                          
                          <div>
                            <label className="text-[8.5px] uppercase font-mono font-bold text-stone-400 block">Focus School</label>
                            <select
                              value={pb.category}
                              onChange={(e) => {
                                const c = e.target.value as any;
                                setPendingBooks(prev => prev.map(x => x.tempId === pb.tempId ? { ...x, category: c } : x));
                              }}
                              className="w-full bg-transparent border-b border-dashed border-stone-200 focus:border-red-700 text-stone-800 dark:text-stone-200 focus:outline-none py-0.5 text-[10px] cursor-pointer"
                            >
                              <option value="Leadership" className="dark:bg-stone-950 text-xs text-stone-900 dark:text-stone-100">Leadership</option>
                              <option value="Technology" className="dark:bg-stone-950 text-xs text-stone-900 dark:text-stone-100">Technology</option>
                              <option value="Religion" className="dark:bg-stone-950 text-xs text-stone-900 dark:text-stone-100">Theology &amp; Bible Studies</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="text-[8.5px] uppercase font-mono font-bold text-stone-400 block">Description Summary</label>
                          <textarea
                            value={pb.description}
                            onChange={(e) => {
                              const d = e.target.value;
                              setPendingBooks(prev => prev.map(x => x.tempId === pb.tempId ? { ...x, description: d } : x));
                            }}
                            placeholder="Concise outline..."
                            rows={2}
                            className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-1 text-[10.5px] text-stone-700 dark:text-stone-300 focus:outline-none focus:ring-1 focus:ring-red-700 mt-0.5"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handlePublishBatchBooks}
                    className="w-full bg-red-700 hover:bg-red-800 dark:bg-rose-600 dark:hover:bg-rose-700 text-white py-3.5 rounded-xl text-xs font-extrabold uppercase tracking-wide transition shadow-sm cursor-pointer block"
                  >
                    Verify &amp; Publish {pendingBooks.length} Reference Books
                  </button>
                </div>
              ) : (
                <div className="py-6 text-center text-[11px] text-stone-400 italic">
                  No pending batch files in your publisher workspace. Drop files or use the simulator above to quickly compose a set.
                </div>
              )}

            </div>
          </div>

          {/* Bookshelves Display Column: Filtered, Searchable Shelf Grid */}
          <div className="lg:col-span-8 space-y-4">
            
            {/* Search & Filter controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-stone-50/70 dark:bg-stone-900/40 p-3.5 rounded-2xl border border-stone-200 dark:border-stone-800">
              <input
                type="text"
                value={librarySearch}
                onChange={(e) => setLibrarySearch(e.target.value)}
                placeholder="Search syllabus books or student whitepapers..."
                className="text-xs bg-white dark:bg-stone-950 px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 focus:outline-none focus:ring-1 focus:ring-red-700 w-full sm:max-w-xs cursor-text text-stone-900 focus:bg-white dark:focus:bg-stone-950 dark:text-stone-100"
              />

              <div className="flex items-center space-x-2 text-[11px]">
                <span className="font-mono text-stone-400 font-bold uppercase tracking-wider hidden sm:inline">Active Track Filter:</span>
                <span className="font-bold text-stone-700 dark:text-stone-300 font-mono text-[10.5px] bg-stone-200/50 dark:bg-stone-800 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700">
                  {activeSchool === "all" ? "All Schools Library" : activeSchool === "computer" ? "Computer IT Library" : activeSchool === "bible" ? "Bible School Library" : "Leadership Library"}
                </span>
              </div>
            </div>

            {/* Filtered Books Shelf Rendering */}
            {(() => {
              // Filter books array
              const filtered = books.filter(b => {
                // Match search
                if (librarySearch.trim() && !b.title.toLowerCase().includes(librarySearch.toLowerCase()) && !b.author.toLowerCase().includes(librarySearch.toLowerCase())) {
                  return false;
                }
                
                // Computer & ICT school track
                if (activeSchool === "computer") {
                  return b.category === "Technology" || b.category === "Science" || b.category === "Business";
                }
                // Bible Seminary school track
                if (activeSchool === "bible") {
                  return b.category === "Religion" || b.category === "Christian Books" || b.category === "Theology" || b.category === "Education" || b.category === "Leadership";
                }
                // Leadership school track
                if (activeSchool === "leadership") {
                  return b.category === "Leadership" || b.category === "Business" || b.category === "Self-Help" || b.category === "Education" || b.category === "Non-Fiction";
                }
                // All tracks shown
                return true;
              });

              if (filtered.length === 0) {
                return (
                  <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-10 text-center text-stone-400 text-xs italic">
                    No specialized reference books match your active division filter or search keyword in this layout view. Publish custom chapters using the Batch Uploader on the left.
                  </div>
                );
              }

              return (
                <div className="grid gap-4 sm:grid-cols-2">
                  {filtered.map(b => (
                    <div key={b.id} className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-4 flex gap-4 transition-all hover:bg-stone-50/40 dark:hover:bg-stone-900/40 text-xs">
                      <div className="h-28 w-20 bg-white dark:bg-slate-900 shrink-0 flex items-center justify-center">
                        <img src={b.coverImage} className="w-full h-full object-contain" referrerPolicy="no-referrer" alt={b.title} />
                      </div>
                      
                      <div className="flex flex-col justify-between min-w-0 flex-1 text-left">
                        <div>
                          <span className="text-[9px] font-mono uppercase bg-stone-100 dark:bg-stone-900 border border-stone-200/70 dark:border-stone-800 text-stone-500 dark:text-stone-400 rounded px-1.5 py-0.5 font-bold w-fit block mb-1">
                            {b.pages} Pages - {b.fileSize || "1.2MB"}
                          </span>
                          <h4 className="font-extrabold text-stone-900 dark:text-stone-100 line-clamp-1 text-[13px]">{b.title}</h4>
                          <span className="text-[10.5px] text-stone-500 italic block mb-1">by {b.author}</span>
                          <p className="text-[10.5px] text-stone-500 dark:text-stone-400 leading-normal line-clamp-2">{b.description}</p>
                        </div>

                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={() => setActiveReadingBook(b)}
                            className="w-full flex items-center justify-center space-x-1.5 rounded-lg bg-stone-900 hover:bg-red-700 text-white dark:bg-stone-800 dark:hover:bg-rose-700 font-bold py-1.5 px-3 text-[10.5px] transition cursor-pointer"
                          >
                            <BookOpen className="h-3.5 w-3.5 shrink-0" />
                            <span>Open Reference Text</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}

          </div>

        </div>

        {/* Dynamic Inline eBook Reader Modal Overlay if a book is open */}
        {activeReadingBook && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs select-none p-4">
            <div className="w-full max-w-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden max-h-[85vh] animate-in zoom-in-95">
              
              {/* Reader Header */}
              <div className="bg-stone-900 text-white p-5 flex items-center justify-between border-b border-stone-800 text-xs">
                <div className="flex items-center space-x-3.5 min-w-0 text-left">
                  <div className="h-10 w-7 shrink-0 rounded bg-stone-800 overflow-hidden flex items-center justify-center">
                    <img src={activeReadingBook.coverImage} className="w-full h-full object-contain" alt="" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[8.5px] font-mono uppercase bg-red-950/90 text-red-200 rounded px-1.5 py-0.5 font-black border border-red-800/80">
                      {activeReadingBook.category} reference book
                    </span>
                    <h4 className="font-extrabold text-white truncate text-xs sm:text-sm mt-0.5">{activeReadingBook.title}</h4>
                    <p className="text-[10px] text-stone-400">Authored by {activeReadingBook.author} - Curated Free Access</p>
                  </div>
                </div>
                
                <button
                  type="button"
                  onClick={() => setActiveReadingBook(null)}
                  className="text-stone-400 hover:text-white rounded-lg p-1 transition cursor-pointer"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              {/* Reader Spine/Body */}
              <div className="p-6 overflow-y-auto font-sans leading-relaxed text-xs text-left text-stone-800 dark:text-stone-200 space-y-4 max-h-[50vh] scrollbar text-justify">
                {activeReadingBook.content ? (
                  <div className="space-y-3.5 selection:bg-red-200 dark:selection:bg-red-800 leading-relaxed text-stone-700 dark:text-stone-300">
                    {parseMarkdownToReact(activeReadingBook.content)}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <h3 className="font-display font-black text-sm uppercase border-b border-stone-100 dark:border-stone-800 pb-2 text-stone-900 dark:text-white">
                      {activeReadingBook.title.toUpperCase()} - SYLLABUS DISCOURSE
                    </h3>
                    <p className="font-bold italic">Reference Companion Study Materials | Registered Archive {activeReadingBook.id}</p>
                    <p>
                      You are currently viewing a verified, free-access academic publication registered inside the digital school library ledger. This textbook features direct, complete guidelines on {activeReadingBook.category === "Leadership" ? "ethical governance structures, political organization theory, and servant leadership" : activeReadingBook.category === "Religion" || activeReadingBook.category === "Christian Books" || activeReadingBook.category === "Theology" ? "scriptural interpretation, biblical theology, and practical ministry service" : "computer server-side routing, runtime optimization, and information systems"}.
                    </p>
                    <h3 className="font-bold text-stone-900 dark:text-white pt-2 text-xs uppercase font-mono">Chapter 1: Foundational Paradigm &amp; System Dynamics</h3>
                    <p>
                      Curated materials suggest that modern administrative paradigms must integrate technological speed with solid, transparent ethics. High-concurrency operations require robust sandbox testing processes, ensuring all container ports and networks bind only under authorized security scopes. Offline capabilities serve as a crucial resilience strategy, guaranteeing that local libraries function autonomously during internet disruptions.
                    </p>
                    <h3 className="font-bold text-stone-900 dark:text-white pt-2 text-xs uppercase font-mono">Chapter 2: Tactical Implementations</h3>
                    <p>
                      Students are advised to review these chapters alongside the prebuilt academic lecture courses available in the left sidebar directory. Always perform self-assessments periodically to grade your retention against high-capacity standards. For official diplomas, file your coursework credits through the registrar payment portal.
                    </p>
                  </div>
                )}
              </div>

              {/* Reading footer */}
              <div className="bg-stone-50 dark:bg-stone-800 p-4 border-t border-stone-200 dark:border-stone-800 flex justify-between items-center text-[10.5px] text-stone-400 font-mono">
                <span>PAGES: 1 - {activeReadingBook.pages || 150} INCLUSIVE</span>
                <span>VERIFICATION STATE: APPROVED SCHOLASTIC MANUAL</span>
              </div>

            </div>
          </div>
        )}

             </div>
          )}
      </div>
      )}
        </div>
      </div>

      {/* SAFARICOM M-PESA STK MODAL */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs select-none p-4">
          <div className="bg-white dark:bg-stone-950 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-2xl p-6 max-w-md w-full text-left space-y-4 animate-in zoom-in-95">
            <div className="flex justify-between items-center border-b border-stone-100 dark:border-stone-900 pb-3">
              <div className="flex items-center space-x-1.5 text-stone-900 dark:text-stone-100">
                <Landmark className="h-5 w-5 text-emerald-600" />
                <span className="font-display font-black text-xs uppercase tracking-wider">M-Pesa Web STK Gateway</span>
              </div>
              <button type="button" onClick={() => setShowPaymentModal(false)} className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed font-sans">
              Tuition and lectures are completely free on Zion Digital Academy. To award collegiate credits, verify academic assessments, and unlock your printed credential assets, submit the standard filing fee.
            </p>

            <div className="bg-stone-50 dark:bg-stone-900 rounded-xl p-3.5 border border-stone-200 dark:border-stone-800 flex items-center justify-between text-xs transition-colors">
              <div>
                <span className="font-bold text-stone-500 block text-[10px] uppercase font-mono tracking-wider">Credential Plan:</span>
                <span className="font-extrabold text-stone-900 dark:text-stone-100">Graduate Scholar Fellowship Diploma</span>
              </div>
              <div className="text-right">
                <span className="font-bold text-stone-500 block text-[10px] uppercase font-mono tracking-wider">Filing cost:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">KES {certificateFee}</span>
              </div>
            </div>

            <form onSubmit={handleCertPaymentSubmit} className="space-y-3.5 pt-1">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono text-stone-400 dark:text-stone-500 tracking-wider font-bold block">
                  Safaricom M-Pesa Phone Number
                </label>
                <input 
                  type="text"
                  required
                  placeholder="0712345678"
                  value={checkoutPhone}
                  onChange={(e) => {
                    setCheckoutPhone(e.target.value);
                    if (certPaymentError) setCertPaymentError(null);
                  }}
                  className="w-full text-xs p-3.5 border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 rounded-xl text-stone-900 dark:text-stone-100 focus:outline-none"
                />
              </div>

              {certPaymentError && (
                <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>{certPaymentError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isPaying}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-xl font-bold uppercase text-xs tracking-wider transition cursor-pointer flex items-center justify-center space-x-1 shadow-sm"
              >
                {isPaying ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin mr-1 shrink-0" />
                    <span>Processing Secure Gateway STK...</span>
                  </>
                ) : (
                  <span>Submit Payment of KES {certificateFee}</span>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Zion Constituent Schools Compliance & Legal Policy Footer */}
      <div id="zion_legal_compliance_footer" className="mt-16 pt-8 border-t border-stone-200 dark:border-stone-800 text-center space-y-4 font-sans select-none pb-8">
        <div className="flex flex-wrap justify-center items-center gap-6 text-[10.5px] font-bold text-stone-600 dark:text-stone-400 font-display uppercase tracking-widest">
          <button 
            type="button" 
            onClick={() => setShowComplianceModal("terms")} 
            className="inline-flex items-center gap-1.5 hover:text-red-700 dark:hover:text-amber-500 cursor-pointer transition underline decoration-dotted decoration-stone-400 decoration-1"
          >
            <FileText className="h-3.5 w-3.5 shrink-0" />
            <span>Terms &amp; Academic Integrity Policy</span>
          </button>
          <span className="text-stone-300 dark:text-stone-700">|</span>
          <button 
            type="button" 
            onClick={() => setShowComplianceModal("privacy")} 
            className="inline-flex items-center gap-1.5 hover:text-red-700 dark:hover:text-amber-500 cursor-pointer transition underline decoration-dotted decoration-stone-400 decoration-1"
          >
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span>Privacy &amp; Personal Data Protection</span>
          </button>
          <span className="text-stone-300 dark:text-stone-700">|</span>
          <button 
            type="button" 
            onClick={() => setShowComplianceModal("accreditation")} 
            className="inline-flex items-center gap-1.5 hover:text-red-700 dark:hover:text-amber-500 cursor-pointer transition underline decoration-dotted decoration-stone-400 decoration-1"
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>Accreditation &amp; Compliance Charter</span>
          </button>
        </div>
        <p className="text-[10px] text-stone-500 dark:text-stone-400 leading-relaxed max-w-2xl mx-auto font-sans">
          Zion Constituent Schools operates under the character-driven "Character, Truth &amp; Utility" framework. Dedicated to practical digital, theological, and leadership training in East Africa. Reconciled and audited with Safaricom M-Pesa academic ledger endpoints.
        </p>
      </div>

      {/* Stateful Legal and Compliance Modal Overlay */}
      {showComplianceModal && (
        <div id="compliance_legal_overlay" className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
          <div className="w-full max-w-xl bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-2xl overflow-hidden max-h-[85vh] flex flex-col my-8 animate-in zoom-in-95 duration-200">
            
            {/* Modal Header */}
            <div className={`p-6 text-white relative ${
              showComplianceModal === "terms" ? "bg-red-800" : (showComplianceModal === "privacy" ? "bg-stone-900" : "bg-blue-900")
            }`}>
              <button 
                type="button" 
                onClick={() => setShowComplianceModal(null)} 
                className="absolute top-4 right-4 text-white/80 hover:text-white p-2 rounded-full hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
              
              <div className="flex items-center space-x-2">
                {showComplianceModal === "terms" && <FileText className="h-5 w-5 text-amber-300" />}
                {showComplianceModal === "privacy" && <ShieldCheck className="h-5 w-5 text-emerald-400" />}
                {showComplianceModal === "accreditation" && <Award className="h-5 w-5 text-yellow-300" />}
                
                <h3 className="font-display font-black text-sm uppercase tracking-widest">
                  {showComplianceModal === "terms" && "Terms & Conditions & Academic Integrity License"}
                  {showComplianceModal === "privacy" && "Personal Data Protection & Privacy Policy Guidelines"}
                  {showComplianceModal === "accreditation" && "Zion Constituent School Accreditation Charter"}
                </h3>
              </div>
              <p className="text-[10px] text-stone-200 mt-1 font-mono uppercase tracking-widest">
                Official Document No: {showComplianceModal === "terms" ? "ZIO-TERM-2026-V1" : (showComplianceModal === "privacy" ? "ZIO-PRIV-2026-V1" : "ZIO-ACCR-2026-V1")} - Status: ACTIVE/RELEASED
              </p>
            </div>

            {/* Modal Body Container */}
            <div className="p-6 overflow-y-auto space-y-6 text-xs text-stone-700 dark:text-stone-300 leading-relaxed font-sans scrollbar-thin">
              
              {showComplianceModal === "terms" && (
                <div className="space-y-4">
                  <div className="p-3 bg-red-100/30 dark:bg-red-950/10 border border-red-200 dark:border-red-900/40 rounded-lg">
                    <strong className="block text-red-900 dark:text-red-400 uppercase tracking-wider text-[10px] font-mono font-bold mb-1">Academic Integrity Undertaking</strong>
                    All students matriculating into Zion Constituent Schools pledge to uphold strict honesty, character, and scholastic rigor.
                  </div>
                  
                  <div className="space-y-3">
                    <h4 className="font-bold text-stone-900 dark:text-white uppercase tracking-wider text-[10.5px]">1. The 12-Week Covenant Standard</h4>
                    <p>
                      Scholars are expected to complete the designated 12-Week course tracks (incorporating Character, Truth, and Utility principles). Regular engagement with the online student portal, quizzes, exams, and community forums is required to complete assignments.
                    </p>

                    <h4 className="font-bold text-stone-900 dark:text-white uppercase tracking-wider text-[10.5px]">2. Course Fees &amp; Financial Stewardship</h4>
                    <p>
                      Academic sustainability requires a flat enrollment/tuition fee of <strong>KES 2,500</strong> for certified course tracks. This is non-refundable and directly supports the continuous operations of local server-side grading nodes, custom AI tutor processing bounds, sandbox terminal setups, and certified digital transcript storage.
                    </p>

                    <h4 className="font-bold text-stone-900 dark:text-white uppercase tracking-wider text-[10.5px]">3. Plagiarism &amp; Generative Integrity Policy</h4>
                    <p>
                      While Zion integrates direct AI Teaching Assistants as personalized 24/7 tutors, students must do their own work. AI solutions must guide study, not replace active research. Exclusively copy-pasting unedited AI essays or source scripts in exams triggers automatic audit and invalidates progress records.
                    </p>

                    <h4 className="font-bold text-stone-900 dark:text-white uppercase tracking-wider text-[10.5px]">4. Pass Metric &amp; Certificate Authority</h4>
                    <p>
                      To qualify for the certified digital diploma and PDF download, scholars must achieve an average final score of <strong>80% or greater</strong> across modular exams and assignments. Failed attempts may be retaken after a minimum cooling period of 2 hours.
                    </p>
                  </div>
                </div>
              )}

              {showComplianceModal === "privacy" && (
                <div className="space-y-4">
                  <div className="p-3 bg-emerald-100/30 dark:bg-emerald-950/10 border border-emerald-200 dark:border-emerald-900/40 rounded-lg">
                    <strong className="block text-emerald-900 dark:text-emerald-400 uppercase tracking-wider text-[10px] font-mono font-bold mb-1">Personal Data Protection Notice</strong>
                    Zion Schools adheres to the strict legal boundaries and student privileges detailed in the Kenya Data Protection Act.
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-bold text-stone-900 dark:text-white uppercase tracking-wider text-[10.5px]">1. Information We Collect</h4>
                    <p>
                      For secure matriculation, Zion registers student names, contact email addresses, mobile numbers (specifically Safaricom/Airtel lines for billing M-Pesa interactions), and academic performance logs (quiz inputs, raw scores, and essay drafts).
                    </p>

                    <h4 className="font-bold text-stone-900 dark:text-white uppercase tracking-wider text-[10.5px]">2. Secure Ledger Processing &amp; Payment Safeguards</h4>
                    <p>
                      All payment records, Safaricom M-Pesa transaction reference strings, and certificate IDs are compiled in an isolated, secure state model. We never store credit card data directly, and transaction details are reconciled with the Safaricom instant ledger to ensure maximum cyber hygiene.
                    </p>

                    <h4 className="font-bold text-stone-900 dark:text-white uppercase tracking-wider text-[10.5px]">3. AI Grading Sandbox Operations</h4>
                    <p>
                      To achieve automated evaluation, submitted papers and assignments are securely uploaded to static Gemini API endpoints. Under the enterprise compliance tier, student inputs are analyzed ONLY for scoring based on the curriculum rubric, and are never saved, indexed, or utilized for generative telemetry training by intermediate models.
                    </p>

                    <h4 className="font-bold text-stone-900 dark:text-white uppercase tracking-wider text-[10.5px]">4. Right to Purge and Ledger Access</h4>
                    <p>
                      Scholars hold total ownership of their personal learning history. You have the inalienable right to query your digital record, request a complete backup, or instruct the administrator to wipe your profile data and active session registers.
                    </p>
                  </div>
                </div>
              )}

              {showComplianceModal === "accreditation" && (
                <div className="space-y-4">
                  <div className="p-3 bg-blue-100/40 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/40 rounded-lg">
                    <strong className="block text-blue-900 dark:text-blue-400 uppercase tracking-wider text-[10px] font-mono font-bold mb-1">Dual-Key Validation Charter</strong>
                    Zion Constituent Schools operates as an independent post-secondary technical institute, implementing certified vocational education frameworks.
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-bold text-stone-900 dark:text-white uppercase tracking-wider text-[10.5px]">1. Core Curriculum Validation</h4>
                    <p>
                      Our program integrates critical technical instruction (Web Development, Office Processing, Programming Logic) alongside ethical grounding (Theological Bible Studies, Inductive Methods, Servant Leadership Governance). This multi-disciplinary approach prepares thinkers who can deploy secure modern systems with ethical and moral integrity.
                    </p>

                    <h4 className="font-bold text-stone-900 dark:text-white uppercase tracking-wider text-[10.5px]">2. Digital Certificate UUID Verification</h4>
                    <p>
                      All earned certificates are generated with a unique, cryptographically-generated UUID code. This code can be publicly verified on the Zion portal, enabling potential employers, ministries, or local councils to instantly confirm the authenticity of graduates' coursework credits.
                    </p>

                    <h4 className="font-bold text-stone-900 dark:text-white uppercase tracking-wider text-[10.5px]">3. Administrative Manual Release Framework</h4>
                    <p>
                      In adherence to strict technical design rules, AI components do not possess singular authority to issue diplomas. The classroom AI engine scores the quizzes and automatically populates draft certificate documents; however, a manual "Final Action Review" is required by the human Lead Administrator before the final digital certificate is validated and emailed.
                    </p>
                  </div>
                </div>
              )}

            </div>

            {/* Modal Actions */}
            <div className="p-5 border-t border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 flex items-center justify-between">
              <span className="text-[10px] font-mono text-stone-400">2026 Zion Constituent Schools</span>
              <button 
                type="button" 
                onClick={() => setShowComplianceModal(null)}
                className={`px-5 py-2 rounded-xl text-white font-extrabold text-[11px] uppercase tracking-wider cursor-pointer font-sans transition ${
                  showComplianceModal === "terms" ? "bg-red-700 hover:bg-red-800" : (showComplianceModal === "privacy" ? "bg-stone-900 hover:bg-black" : "bg-blue-700 hover:bg-blue-800")
                }`}
              >
                Acknowledge &amp; Close Policy
              </button>
            </div>

          </div>
        </div>
      )}

      {/* CONGRATULATIONS EXAM MODAL */}
      {showCongratsModal && (
        <div id="exam_congrats_modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs select-none">
          <div className="w-full max-w-md bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 text-center">
            
            {/* Celebration Graphics Banner */}
            <div className="bg-red-700 p-8 text-white relative overflow-hidden flex flex-col items-center justify-center">
              <div className="absolute inset-0 bg-radial-gradient from-white/10 to-transparent pointer-events-none" />
              <div className="rounded-full bg-white/10 p-4 mb-3 shrink-0">
                <Award className="h-12 w-12 text-amber-300" />
              </div>
              <h3 className="font-display font-black text-lg uppercase tracking-wider font-sans">Assessment Recorded</h3>
              <p className="text-xs text-red-100 mt-1 font-mono">Exam successfully finalized and graded</p>
            </div>

            <div className="p-6 space-y-5 text-center">
              <div>
                <span className="text-[10px] font-mono uppercase font-bold text-stone-400 block tracking-widest mb-1">YOUR EXAM GRADE ACHIEVEMENT</span>
                <strong className="text-4xl font-black font-mono text-zinc-950 dark:text-white">{congratsScore}%</strong>
                <span className={`text-xs font-bold flex items-center justify-center gap-1.5 mt-1.5 ${congratsScore >= 80 ? "text-green-600 dark:text-green-400" : "text-amber-600 dark:text-amber-400"}`}>
                  {congratsScore >= 80 ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>PASS SECURED (80%+ ACHIEVED)</span>
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="h-4 w-4 shrink-0" />
                      <span>BELOW THRESHOLD (REQUIRES 80%+ TO ACCREDIT)</span>
                    </>
                  )}
                </span>
              </div>

              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed font-sans px-2">
                {congratsScore >= 80 
                  ? "You have demonstrated strong academic performance matching Zion Digital specifications. Your scores are written to your official profile ledger."
                  : "Good effort. While your result has been recorded, academy standards require at least 80% to authorize accredited certificates. Review study notes and re-test."
                }
              </p>
            </div>

            <div className="bg-stone-50 dark:bg-stone-800 p-4 border-t border-stone-200 dark:border-stone-700 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowCongratsModal(false);
                  if (onNavigate) {
                    onNavigate("dashboard");
                  }
                }}
                className="w-full rounded-xl bg-[#155EEF] hover:bg-[#0F49C7] py-3 text-xs font-extrabold text-white transition cursor-pointer shadow-sm uppercase tracking-wide font-display"
              >
                View My Learning Progress &amp; Charts
              </button>
              <button
                type="button"
                onClick={() => setShowCongratsModal(false)}
                className="w-full rounded-xl bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-700 py-2 text-xs font-bold text-stone-600 dark:text-stone-200 border border-stone-200 dark:border-stone-700 transition cursor-pointer font-sans"
              >
                Continue in Classroom Desk
              </button>
            </div>

          </div>
        </div>
      )}

      {/* CONTINUING / REPEAT COURSE ENROLMENT FORM Modal */}
      {showEnrolmentModal && (
        <div id="zion_enrolment_modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-lg bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-800 rounded-2xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
            
            {/* Form Paper Header */}
            <div className="bg-white dark:bg-stone-950 border-b border-stone-200 dark:border-stone-800 p-6 text-center space-y-3 relative">
              <div className="flex justify-center">
                <img 
                  src={zionLogo} 
                  alt="Zion Logo" 
                  className="h-16 w-auto object-contain drop-shadow-md"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-mono tracking-widest font-black text-amber-600 dark:text-amber-400 block uppercase">ZION DIGITAL APP &amp; ACADEMY</span>
                <h3 className="font-display font-black text-lg text-stone-900 dark:text-stone-100 uppercase tracking-tight">CONTINUING / REPEAT COURSE ENROLMENT FORM</h3>
                <p className="text-[10px] text-stone-500 dark:text-stone-400 font-mono">OFFICE OF THE REGISTRAR - REGISTRATION LEDGER ENTRY</p>
              </div>
              
              <button 
                type="button"
                onClick={() => setShowEnrolmentModal(false)}
                className="absolute top-3 right-4 text-stone-400 hover:text-stone-700 dark:hover:text-stone-300 p-1 cursor-pointer"
                aria-label="Close enrolment modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form Fields container */}
            <form onSubmit={handleEnrolmentSubmit} className="p-6 space-y-4 text-left">
              
              <div className="grid gap-4 sm:grid-cols-2">
                {/* Student Full Name */}
                <div className="space-y-1">
                  <label className="text-[9.5px] uppercase font-mono text-stone-500 dark:text-stone-400 tracking-wider font-bold block">
                    Student Full Name *
                  </label>
                  <input 
                    type="text"
                    required
                    placeholder="Enter full name"
                    value={enrolmentStudentName}
                    onChange={(e) => {
                      setEnrolmentStudentName(e.target.value);
                      if (enrolmentError) setEnrolmentError(null);
                    }}
                    className="w-full text-xs p-3 border border-stone-300 dark:border-stone-800 bg-white dark:bg-stone-950 rounded-xl text-stone-900 dark:text-stone-100 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                {/* Student ID / Acc No */}
                <div className="space-y-1">
                  <label className="text-[9.5px] uppercase font-mono text-stone-500 dark:text-stone-400 tracking-wider font-bold block">
                    Student Admission / ID
                  </label>
                  <input 
                    type="text"
                    placeholder="e.g. ZIO01/015/26"
                    value={enrolmentAdmNo}
                    onChange={(e) => setEnrolmentAdmNo(e.target.value)}
                    className="w-full text-xs p-3 border border-stone-300 dark:border-stone-800 bg-white dark:bg-stone-950 rounded-xl text-stone-900 dark:text-stone-100 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                  <p className="text-[8.5px] text-stone-400 dark:text-stone-500 font-mono leading-none">Leave blank for automatic ZIO indexing sequence.</p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {/* Phone Number */}
                <div className="space-y-1">
                  <label className="text-[9.5px] uppercase font-mono text-stone-500 dark:text-stone-400 tracking-wider font-bold block">
                    Contact Mobile Number (M-Pesa) *
                  </label>
                  <input 
                    type="tel"
                    required
                    placeholder="e.g. 07XXXXXXXX"
                    value={enrolmentPhone}
                    onChange={(e) => {
                      setEnrolmentPhone(e.target.value);
                      if (enrolmentError) setEnrolmentError(null);
                    }}
                    className="w-full text-xs p-3 border border-stone-300 dark:border-stone-800 bg-white dark:bg-stone-950 rounded-xl text-stone-900 dark:text-stone-100 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                {/* Email Address */}
                <div className="space-y-1">
                  <label className="text-[9.5px] uppercase font-mono text-stone-500 dark:text-stone-400 tracking-wider font-bold block">
                    Official Email Address
                  </label>
                  <input 
                    type="email"
                    placeholder="student@zion.ac.ke"
                    value={enrolmentEmail}
                    onChange={(e) => setEnrolmentEmail(e.target.value)}
                    className="w-full text-xs p-3 border border-stone-300 dark:border-stone-800 bg-white dark:bg-stone-950 rounded-xl text-stone-900 dark:text-stone-100 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Course Selection Dropdown */}
              <div className="space-y-1">
                <label className="text-[9.5px] uppercase font-mono text-stone-500 dark:text-stone-400 tracking-wider font-bold block">
                  Select Certified Course Track *
                </label>
                <select
                  required
                  value={enrolmentSelectedCourseId}
                  onChange={(e) => setEnrolmentSelectedCourseId(e.target.value)}
                  className="w-full text-xs p-3 border border-stone-300 dark:border-stone-800 bg-white dark:bg-stone-950 rounded-xl text-stone-900 dark:text-stone-100 focus:ring-1 focus:ring-blue-500 focus:outline-none cursor-pointer"
                >
                  {[
                    ...PREBUILT_LESSONS,
                    ...COMPUTER_LESSONS,
                    ...BIBLE_LESSONS,
                    ...PROFESSIONAL_LESSONS,
                    ...INNOVATION_LESSONS,
                    ...PUBLISHING_LESSONS,
                  ].map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.courseCode ? `[${c.courseCode.split('/')[0]}] ` : ""}{c.topic} (KES {c.courseFee?.toLocaleString()} - {c.duration || "4 Months"})
                    </option>
                  ))}
                </select>
              </div>

              {/* Enrolment Category / Type selection */}
              <div className="space-y-1">
                <label className="text-[9.5px] uppercase font-mono text-stone-500 dark:text-stone-400 tracking-wider font-bold block">
                  Enrolment Classification Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setEnrolmentType("new")}
                    className={`p-2.5 rounded-xl border text-center text-[10px] font-bold transition cursor-pointer ${
                      enrolmentType === "new"
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-white dark:bg-stone-950 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-900"
                    }`}
                  >
                    New Student
                  </button>
                  <button
                    type="button"
                    onClick={() => setEnrolmentType("continuing")}
                    className={`p-2.5 rounded-xl border text-center text-[10px] font-bold transition cursor-pointer ${
                      enrolmentType === "continuing"
                        ? "bg-amber-600 text-white border-amber-600"
                        : "bg-white dark:bg-stone-950 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-900"
                    }`}
                  >
                    Continuing Status
                  </button>
                  <button
                    type="button"
                    onClick={() => setEnrolmentType("repeat")}
                    className={`p-2.5 rounded-xl border text-center text-[10px] font-bold transition cursor-pointer ${
                      enrolmentType === "repeat"
                        ? "bg-red-700 text-white border-red-700"
                        : "bg-white dark:bg-stone-950 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-900"
                    }`}
                  >
                    Repeat / Supp
                  </button>
                </div>
              </div>

              {/* Secure Safaricom M-Pesa Integration Details */}
              <div className="bg-amber-500/10 dark:bg-amber-400/5 p-4 rounded-xl border border-amber-500/15 space-y-2 text-xs">
                <div className="flex justify-between items-center font-bold text-amber-900 dark:text-amber-400 text-[10.5px]">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                    <span>SECURE TUITION PAYMENT CLEARANCE</span>
                  </span>
                  <span className="font-mono">PAYBILL: 542542</span>
                </div>
                <p className="text-[10px] text-stone-600 dark:text-stone-400 leading-relaxed font-sans">
                  To complete enrollment, execute transfer manually via Lipa Na M-Pesa. Use account string: <strong className="font-mono text-stone-800 dark:text-stone-100">888576# + {enrolmentStudentName || "STUDENT_NAME"}</strong>. Enter tuition fee corresponding to your selected course track above.
                </p>
                <div className="mt-2 text-left">
                  <label className="text-[9.5px] uppercase font-mono font-bold text-amber-800 dark:text-amber-400 block mb-1">
                    M-Pesa Receipt Transaction Code *
                  </label>
                  <input 
                    type="text"
                    required
                    placeholder="e.g. RJ73HS937H"
                    value={enrolmentMpesaCode}
                    onChange={(e) => {
                      setEnrolmentMpesaCode(e.target.value);
                      if (enrolmentError) setEnrolmentError(null);
                    }}
                    className="w-full text-xs font-mono p-2.5 border border-amber-500/20 bg-white dark:bg-stone-950 rounded-lg text-stone-900 dark:text-stone-100 focus:outline-none"
                  />
                </div>
              </div>

              {/* Dynamic Live Admission Code Generation Preview */}
              <div className="bg-stone-100 dark:bg-stone-950 p-3 rounded-xl border border-stone-200 dark:border-stone-800 text-center text-xs">
                <span className="text-[9px] uppercase tracking-widest font-mono font-bold text-stone-400 block">EXPECTED ADMISSION LEDGER CODE</span>
                <span className="font-mono text-sm font-black text-amber-600 dark:text-amber-400 tracking-wider">
                  {enrolmentAdmNo.trim() || `${
                    [
                      ...PREBUILT_LESSONS,
                      ...COMPUTER_LESSONS,
                      ...BIBLE_LESSONS,
                      ...PROFESSIONAL_LESSONS,
                      ...INNOVATION_LESSONS,
                      ...PUBLISHING_LESSONS,
                    ].find((c) => c.id === enrolmentSelectedCourseId)?.courseCode?.split('/')[0] || "ZIO01"
                  }/015/26`}
                </span>
              </div>

              {/* Signature / Certification check */}
              <label className="flex items-start space-x-2 text-[10px] text-stone-600 dark:text-stone-400 cursor-pointer">
                <input 
                  type="checkbox" 
                  required 
                  className="mt-0.5 rounded border-stone-300 dark:border-stone-800" 
                />
                <span>I confirm that I am registering for the specified Zion track. I acknowledge that all terms align with active course codes and academic integrity frameworks.</span>
              </label>

              {enrolmentError && (
                <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>{enrolmentError}</span>
                </div>
              )}

              {/* Footer action buttons */}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEnrolmentModal(false)}
                  className="w-1/3 py-3 bg-white dark:bg-stone-950 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-800 rounded-xl font-bold text-xs uppercase cursor-pointer text-center tracking-wider transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingEnrolment}
                  className="w-2/3 py-3 bg-blue-700 hover:bg-blue-800 disabled:bg-blue-300 text-white rounded-xl font-black text-xs uppercase cursor-pointer text-center tracking-wider transition flex items-center justify-center space-x-1"
                >
                  {isSubmittingEnrolment ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin mr-1 shrink-0" />
                      <span>Verifying Application Ledger...</span>
                    </>
                  ) : (
                    <span>Submit Enrolment Form</span>
                  )}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* STUDENT DIGITAL IDENTITY CARD MODAL */}
      {showStudentIdModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shadow-2xl text-left">
            <div className="bg-gradient-to-r from-[#0B254D] to-[#155EEF] p-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img src={zionLogo} alt="Zion Crest" className="h-10 w-10 rounded-full bg-slate-950 border border-[#F5B82E] object-contain" />
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-widest text-blue-200">Zion Digital Ecosystem</p>
                  <h3 className="font-display text-sm font-bold">Official Student Identity Card</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowStudentIdModal(false)}
                className="rounded-lg bg-white/10 hover:bg-white/20 p-1.5 text-white cursor-pointer"
                aria-label="Close Student ID"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400">Student Name</p>
                  <p className="text-base font-bold text-[#0B254D] dark:text-white">
                    {enrolmentList[0]?.studentName || currentUser?.name || "Registered Scholar"}
                  </p>
                  <p className="text-[11px] text-slate-500">{currentUser?.email || "student@ziondigital.ac.ke"}</p>
                </div>
                <span className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 text-[10px] font-bold uppercase">
                  Active
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-[11px]">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3">
                  <p className="text-slate-400 uppercase font-bold text-[9.5px]">Student ID Index</p>
                  <p className="font-mono font-bold text-[#0B254D] dark:text-white mt-0.5">
                    {enrolmentList[0]?.admNo || academicCtx.students[0]?.admNo || "ZD-2026-001"}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3">
                  <p className="text-slate-400 uppercase font-bold text-[9.5px]">Primary Campus</p>
                  <p className="font-bold text-[#0B254D] dark:text-white mt-0.5">Bungoma Sanctuary</p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 col-span-2">
                  <p className="text-slate-400 uppercase font-bold text-[9.5px]">Active Academy Track</p>
                  <p className="font-bold text-[#155EEF] dark:text-blue-400 mt-0.5 capitalize">
                    {activeSchool === "all" ? "Unified All-Academies Track" : `${activeSchool} Division`} · {enrolmentList.length} Course Registration(s)
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-[#0B254D] dark:text-white hover:border-[#155EEF] cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print ID Badge</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowStudentIdModal(false)}
                  className="rounded-xl bg-[#155EEF] hover:bg-[#0F49C7] text-white px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STUDENT FEE STATEMENT & RECEIPTS MODAL */}
      {showFeeStatementModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shadow-2xl text-left">
            <div className="bg-[#0B254D] p-5 text-white flex items-center justify-between">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-widest text-blue-200">Zion Student Finance Ledger</p>
                <h3 className="font-display text-base font-bold">Fee Statement &amp; Official Receipts</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowFeeStatementModal(false)}
                className="rounded-lg bg-white/10 hover:bg-white/20 p-1.5 text-white cursor-pointer"
                aria-label="Close Fee Statement"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl bg-[#F4F8FF] dark:bg-slate-800/60 p-3">
                  <p className="text-[10px] text-slate-500 uppercase font-bold">Enrolments</p>
                  <p className="text-base font-bold text-[#0B254D] dark:text-white tabular-nums">{enrolmentList.length}</p>
                </div>
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 p-3">
                  <p className="text-[10px] text-emerald-700 dark:text-emerald-300 uppercase font-bold">Library Pass</p>
                  <p className="text-base font-bold text-emerald-700 dark:text-emerald-300">
                    {isLibraryPaid ? "Paid (KES 250)" : "Due (KES 250)"}
                  </p>
                </div>
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 p-3">
                  <p className="text-[10px] text-amber-800 dark:text-amber-300 uppercase font-bold">Diploma Filing</p>
                  <p className="text-base font-bold text-amber-800 dark:text-amber-300">
                    {isCertificatePaid ? "Cleared" : `KES ${certificateFee}`}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-[#0B254D] dark:text-white uppercase tracking-wider text-[11px]">
                  Course &amp; Receipt History
                </h4>
                {enrolmentList.length === 0 && !isLibraryPaid ? (
                  <p className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-4 text-center text-slate-500">
                    No tuition receipts recorded yet. Register for a certified course or library pass to view official receipts here.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {isLibraryPaid && (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between">
                        <div>
                          <p className="font-bold text-[#0B254D] dark:text-white">Campus Library Matriculation</p>
                          <p className="text-[11px] text-slate-500">Official Digital Study Receipt</p>
                        </div>
                        <span className="font-mono font-bold text-emerald-600 tabular-nums">KES 250 · PAID</span>
                      </div>
                    )}
                    {enrolmentList.map((enr: any) => (
                      <div key={enr.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-[#0B254D] dark:text-white truncate">{enr.courseTopic}</p>
                          <p className="text-[11px] font-mono text-slate-500">
                            {enr.admNo} · Ref: {enr.mpesaTransactionCode || "MPESA"}
                          </p>
                        </div>
                        <span className="font-mono font-bold text-[#155EEF] shrink-0 tabular-nums">
                          KES {Number(enr.courseFee || 0).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-[#0B254D] dark:text-white cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print Statement</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowFeeStatementModal(false)}
                  className="rounded-xl bg-[#155EEF] hover:bg-[#0F49C7] text-white px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
