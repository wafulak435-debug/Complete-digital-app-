import React, { useState, useEffect } from "react";
import {
  Compass,
  Award,
  BookOpen,
  Users,
  CheckCircle2,
  Target,
  Mic,
  Scale,
  Briefcase,
  PenTool,
  ArrowRight,
  Sparkles,
  MessageSquare,
  Calendar,
  Lightbulb,
} from "lucide-react";
import { User } from "../types";
import { invokeGeminiAction } from "../lib/aiClient";

interface LeadershipCentreProps {
  currentUser: User | null;
  onLogIn: () => void;
  onNavigate?: (view: string) => void;
  onUnlockBadge?: (badgeId: string) => void;
}

interface MentorshipRequest {
  id: string;
  mentorName: string;
  focusArea: string;
  note: string;
  date: string;
  status: "Submitted" | "Matched";
}

interface JournalEntry {
  id: string;
  title: string;
  reflection: string;
  actionStep: string;
  date: string;
}

const DAILY_LEADERSHIP_LESSONS = [
  {
    day: "Today's Principle",
    title: "Servant Authority & Institutional Stewardship",
    scripture: "Mark 10:43-45",
    summary:
      "Lasting Christian leadership balances clear strategic direction with sacrificial care for those entrusted to your ministry, team, or enterprise.",
    practice: "Identify one bottleneck facing a teammate today and resolve it silently before noon.",
  },
  {
    day: "Communication & Speaking",
    title: "Clarity Before Persuasion",
    scripture: "Habakkuk 2:2",
    summary:
      "Write the vision plainly so even the newest volunteer can run with it. Structure every talk around one core truth, two real stories, and one clear call to action.",
    practice: "Draft a 90-second opening for your next meeting without jargon or filler words.",
  },
  {
    day: "Conflict Resolution",
    title: "Restorative Alignment in Teams",
    scripture: "Matthew 18:15",
    summary:
      "Address misunderstandings directly, privately, and early. Separate the shared mission from personal friction so dignity stays intact.",
    practice: "Ask 'What outcome honours both truth and unity here?' before responding to disagreement.",
  },
];

const LEADERSHIP_WORKSHOPS = [
  {
    id: "ws-public-speaking",
    title: "Public Speaking & Homiletics Lab",
    track: "Communication",
    duration: "4 Modules",
    summary: "Voice projection, sermon structure, executive briefings, and Q&A composure.",
    icon: Mic,
  },
  {
    id: "ws-decision-making",
    title: "Ethical Decision-Making & Governance",
    track: "Governance",
    duration: "5 Modules",
    summary: "Evaluating risk, stewarding ministry budgets, and board-level accountability.",
    icon: Scale,
  },
  {
    id: "ws-conflict",
    title: "Conflict Resolution & Mediation",
    track: "Team Dynamics",
    duration: "3 Modules",
    summary: "De-escalation protocols, restorative dialogue, and church/workplace peacemaking.",
    icon: Users,
  },
  {
    id: "ws-strategy",
    title: "Strategic Planning & Project Execution",
    track: "Management",
    duration: "6 Modules",
    summary: "90-day OKRs, milestone tracking, volunteer mobilization, and impact measurement.",
    icon: Target,
  },
];

const CASE_SIMULATIONS = [
  {
    id: "sim-1",
    title: "Youth Ministry Budget Shortfall Before Regional Summit",
    scenario:
      "Seven days before a 400-delegate youth conference, expected sponsor pledges fall 35% short while transport deposits are due tomorrow.",
    options: [
      {
        label: "Cancel the summit immediately without consulting team leads",
        score: 40,
        feedback: "Avoids debt, but misses collaborative solutions and discourages registered delegates prematurely.",
      },
      {
        label: "Convene department leads, trim non-essential hospitality costs, negotiate 48-hour vendor terms, and transparently invite partner pledges",
        score: 95,
        feedback: "Exemplary stewardship: combines rapid fiscal discipline, transparent stakeholder trust, and mission preservation.",
      },
      {
        label: "Borrow high-interest short-term funds silently and hope registration covers it",
        score: 25,
        feedback: "High governance risk: conceals deficits from oversight leaders and compromises institutional integrity.",
      },
    ],
  },
  {
    id: "sim-2",
    title: "Cross-Department Friction Between Tech & Media Teams",
    scenario:
      "Live broadcast slides arrived late during Sunday service, prompting public complaints between two ministry coordinators.",
    options: [
      {
        label: "Hold a joint Tuesday review with clear checklists, rehearsal lock-in 24h early, and mutual grace agreement",
        score: 95,
        feedback: "Fixes both the broken workflow and the relational tension constructively.",
      },
      {
        label: "Reprimand both coordinators publicly to set an example",
        score: 30,
        feedback: "Breeds defensiveness and erodes volunteer morale without improving handoff systems.",
      },
      {
        label: "Ignore the friction and hope next week improves on its own",
        score: 35,
        feedback: "Unresolved process gaps reliably repeat under live deadline pressure.",
      },
    ],
  },
];

const MENTOR_DIRECTORY = [
  {
    id: "mentor-1",
    name: "Bishop Kelvin Opara Wafula",
    role: "Executive Leadership & Governance",
    availability: "Thursdays · Virtual / Bungoma",
  },
  {
    id: "mentor-2",
    name: "Dr. Catherine Nekesa",
    role: "Academic & Institutional Administration",
    availability: "Tuesdays · Virtual Classroom",
  },
  {
    id: "mentor-3",
    name: "Prof. Edwin Muliro",
    role: "Technology, Digital Strategy & Entrepreneurship",
    availability: "Fridays · Virtual",
  },
  {
    id: "mentor-4",
    name: "Rev. Silas Wafula",
    role: "Pastoral Care, Preaching & Ministry Finance",
    availability: "Wednesdays · Virtual",
  },
];

export default function LeadershipCentre({
  currentUser,
  onLogIn,
  onNavigate,
  onUnlockBadge,
}: LeadershipCentreProps) {
  const [activeTab, setActiveTab] = useState<
    "overview" | "workshops" | "assessment" | "simulations" | "mentorship" | "journal"
  >("overview");
  const [lessonIndex, setLessonIndex] = useState(0);

  // Self-assessment scores (1..5)
  const [scores, setScores] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem("ZION_LEADERSHIP_SCORES");
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      vision: 4,
      integrity: 5,
      communication: 3,
      stewardship: 4,
      delegation: 3,
      resilience: 4,
    };
  });

  // Simulation responses
  const [simSelections, setSimSelections] = useState<Record<string, number>>({});

  // Mentorship requests
  const [mentorshipRequests, setMentorshipRequests] = useState<MentorshipRequest[]>(() => {
    try {
      const saved = localStorage.getItem("ZION_MENTORSHIP_REQUESTS");
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });
  const [selectedMentor, setSelectedMentor] = useState(MENTOR_DIRECTORY[0].name);
  const [mentorFocus, setMentorFocus] = useState("Strategic Ministry Leadership");
  const [mentorNote, setMentorNote] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  // Personal development journal
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(() => {
    try {
      const saved = localStorage.getItem("ZION_LEADERSHIP_JOURNAL");
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      {
        id: "j-seed-1",
        title: "90-Day Stewardship Roadmap",
        reflection: "Clarified weekly prayer and operations standups so volunteer team leads stay aligned.",
        actionStep: "Publish shared calendar deadlines every Monday 8:00 AM.",
        date: "2026-04-01",
      },
    ];
  });
  const [journalTitle, setJournalTitle] = useState("");
  const [journalReflection, setJournalReflection] = useState("");
  const [journalAction, setJournalAction] = useState("");

  // AI Leadership Coach
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiCoachingReply, setAiCoachingReply] = useState("");
  const [isCoaching, setIsCoaching] = useState(false);

  useEffect(() => {
    localStorage.setItem("ZION_LEADERSHIP_SCORES", JSON.stringify(scores));
  }, [scores]);

  useEffect(() => {
    localStorage.setItem("ZION_MENTORSHIP_REQUESTS", JSON.stringify(mentorshipRequests));
  }, [mentorshipRequests]);

  useEffect(() => {
    localStorage.setItem("ZION_LEADERSHIP_JOURNAL", JSON.stringify(journalEntries));
  }, [journalEntries]);

  const totalCompetencyPct = Math.round(
    (Object.values(scores).reduce<number>((sum, v) => sum + Number(v), 0) / (Object.keys(scores).length * 5)) * 100
  );

  const handleSubmitMentorship = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || currentUser.role === "guest") {
      onLogIn();
      return;
    }
    const req: MentorshipRequest = {
      id: `ment_${Date.now()}`,
      mentorName: selectedMentor,
      focusArea: mentorFocus,
      note: mentorNote.trim() || "Requesting structured mentorship guidance and monthly check-in.",
      date: new Date().toISOString().split("T")[0],
      status: "Submitted",
    };
    setMentorshipRequests((prev) => [req, ...prev]);
    setMentorNote("");
    setNotice(`Mentorship request dispatched to ${selectedMentor}.`);
    onUnlockBadge?.("badge_4");
  };

  const handleSaveJournal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!journalTitle.trim() || !journalReflection.trim()) return;
    const entry: JournalEntry = {
      id: `jr_${Date.now()}`,
      title: journalTitle.trim(),
      reflection: journalReflection.trim(),
      actionStep: journalAction.trim() || "Review progress during weekly accountability check.",
      date: new Date().toISOString().split("T")[0],
    };
    setJournalEntries((prev) => [entry, ...prev]);
    setJournalTitle("");
    setJournalReflection("");
    setJournalAction("");
    setNotice("Leadership journal reflection saved.");
  };

  const handleAskLeadershipCoach = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuestion.trim()) return;
    if (!currentUser || currentUser.role === "guest") {
      onLogIn();
      return;
    }
    setIsCoaching(true);
    setAiCoachingReply("");
    try {
      const res = await invokeGeminiAction("assistant", "/api/ai/assistant", {
        prompt: `You are a senior Christian Leadership & Organizational Governance Mentor at Zion Digital. Provide practical, biblical, and actionable guidance for this leadership scenario: ${aiQuestion.trim()}`,
        category: "Leadership Coaching",
      });
      setAiCoachingReply(
        res?.text ||
          "Lead with clarity, humility, and documented accountability: align stakeholders around a written goal, delegate ownership clearly, and follow up consistently."
      );
    } catch {
      setAiCoachingReply(
        "Leadership Coaching Framework: 1) Clarify the mission & non-negotiable values, 2) Listen actively to affected teammates, 3) Assign concrete timelines with measurable stewardship checks."
      );
    } finally {
      setIsCoaching(false);
    }
  };

  const currentLesson = DAILY_LEADERSHIP_LESSONS[lessonIndex % DAILY_LEADERSHIP_LESSONS.length];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 md:py-8 space-y-6 text-left">
      {/* Header Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-[#0B254D] via-[#123A78] to-[#155EEF] text-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10px] font-mono font-bold uppercase tracking-widest text-[#F5B82E]">
              <Compass className="h-3.5 w-3.5" />
              Zion Leadership Development Centre
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              Equipping Servant Leaders for Church, Enterprise &amp; Society
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed">
              Structured leadership courses, daily executive lessons, self-assessment diagnostics, ethical decision simulations, faculty mentorship, and personal growth journals.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-center">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-blue-200">
                Readiness Score
              </span>
              <span className="font-display text-2xl font-extrabold text-[#F5B82E] tabular-nums">
                {totalCompetencyPct}%
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate?.("school")}
              className="rounded-xl bg-[#F5B82E] hover:bg-[#E5A91E] text-[#0B254D] px-4 py-3 text-xs font-bold flex flex-col items-center justify-center gap-1 transition cursor-pointer"
            >
              <Award className="h-4 w-4" />
              <span>Earn Certificates</span>
            </button>
          </div>
        </div>
      </section>

      {notice && (
        <div className="rounded-xl border border-blue-200 dark:border-blue-800 bg-[#EFF6FF] dark:bg-blue-950/40 px-4 py-3 text-xs text-[#0B254D] dark:text-blue-200 flex items-center justify-between gap-3">
          <span className="font-semibold">{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="font-bold underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Tab Strip */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: "overview", label: "Daily Lesson & Overview", icon: Lightbulb },
          { id: "workshops", label: "Skill Workshops", icon: BookOpen },
          { id: "assessment", label: "Self-Assessment", icon: Target },
          { id: "simulations", label: "Case Simulations", icon: Briefcase },
          { id: "mentorship", label: "Mentorship", icon: Users },
          { id: "journal", label: "Growth Journal", icon: PenTool },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as any)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                active
                  ? "bg-[#155EEF] text-white shadow-xs"
                  : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-[#155EEF]"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: DAILY LESSON & OVERVIEW */}
      {activeTab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-widest font-bold text-[#155EEF] bg-[#EFF6FF] dark:bg-blue-950/60 px-2.5 py-1 rounded-md">
                  {currentLesson.day} · {currentLesson.scripture}
                </span>
                <button
                  type="button"
                  onClick={() => setLessonIndex((i) => (i + 1) % DAILY_LEADERSHIP_LESSONS.length)}
                  className="text-xs font-bold text-[#155EEF] hover:underline cursor-pointer"
                >
                  Next Lesson &rarr;
                </button>
              </div>
              <h2 className="font-display text-xl font-bold text-[#0B254D] dark:text-white">
                {currentLesson.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {currentLesson.summary}
              </p>
              <div className="rounded-xl bg-[#F4F8FF] dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900 p-4 text-xs">
                <p className="font-bold text-[#0B254D] dark:text-blue-200 uppercase tracking-wider text-[10px] mb-1">
                  Today&apos;s Leadership Practice
                </p>
                <p className="text-slate-700 dark:text-slate-200">{currentLesson.practice}</p>
              </div>
            </div>

            {/* Leadership AI Coach */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#155EEF]">
                <Sparkles className="h-4 w-4" />
                <h3 className="font-display text-base font-bold text-[#0B254D] dark:text-white">
                  AI Leadership &amp; Governance Coach
                </h3>
              </div>
              <form onSubmit={handleAskLeadershipCoach} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={aiQuestion}
                  onChange={(e) => setAiQuestion(e.target.value)}
                  placeholder="Ask about team conflict, church governance, project strategy, or public speaking..."
                  className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs outline-none focus:border-[#155EEF]"
                />
                <button
                  type="submit"
                  disabled={isCoaching}
                  className="rounded-xl bg-[#155EEF] hover:bg-[#0F49C7] text-white px-4 py-2.5 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                >
                  {isCoaching ? "Coaching..." : "Ask Coach"}
                </button>
              </form>
              {aiCoachingReply && (
                <div className="rounded-xl bg-[#EFF6FF] dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 p-4 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {aiCoachingReply}
                </div>
              )}
            </div>
          </div>

          {/* Right Rail: Quick Links into Ecosystem */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <h3 className="font-display text-base font-bold text-[#0B254D] dark:text-white">
                Leadership Pathways
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Advance directly into accredited courses, mentoring sessions, or peer discussions.
              </p>
              <div className="space-y-2.5">
                {[
                  {
                    title: "Zion Leadership Institute Courses",
                    sub: "Full diplomas, CATs, and transcripts",
                    action: () => onNavigate?.("school"),
                    icon: Award,
                  },
                  {
                    title: "Leadership Community Forum",
                    sub: "Connect with cohort fellows on Zion Connect",
                    action: () => onNavigate?.("community"),
                    icon: MessageSquare,
                  },
                  {
                    title: "Upcoming Leadership Summits",
                    sub: "Conferences & live workshops calendar",
                    action: () => onNavigate?.("events-centre"),
                    icon: Calendar,
                  },
                ].map((link) => {
                  const Icon = link.icon;
                  return (
                    <button
                      key={link.title}
                      type="button"
                      onClick={link.action}
                      className="w-full flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 text-left hover:border-[#155EEF] hover:bg-[#EFF6FF]/60 dark:hover:bg-blue-950/20 transition cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-9 w-9 rounded-lg bg-[#EFF6FF] dark:bg-blue-950 text-[#155EEF] flex items-center justify-center shrink-0">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#0B254D] dark:text-white truncate">{link.title}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{link.sub}</p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-[#155EEF] shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: WORKSHOPS */}
      {activeTab === "workshops" && (
        <div className="grid gap-4 md:grid-cols-2">
          {LEADERSHIP_WORKSHOPS.map((ws) => {
            const Icon = ws.icon;
            return (
              <div
                key={ws.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold uppercase text-[#155EEF] bg-[#EFF6FF] dark:bg-blue-950 px-2.5 py-0.5 rounded">
                      {ws.track}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">{ws.duration}</span>
                  </div>
                  <div className="flex items-center gap-2.5 pt-1">
                    <div className="h-9 w-9 rounded-lg bg-[#0B254D] text-[#F5B82E] flex items-center justify-center shrink-0">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h3 className="font-display text-base font-bold text-[#0B254D] dark:text-white">
                      {ws.title}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{ws.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate?.("school")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#155EEF] hover:bg-[#0F49C7] text-white py-2.5 text-xs font-bold transition cursor-pointer"
                >
                  <span>Open Curriculum in Zion School</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: SELF-ASSESSMENT */}
      {activeTab === "assessment" && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B254D] dark:text-white">
                Executive Leadership Competency Diagnostic
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Rate each competency honestly from 1 (Developing) to 5 (Exemplary) to track your personal readiness index.
              </p>
            </div>
            <span className="rounded-xl bg-[#EFF6FF] dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-4 py-2 font-mono text-sm font-extrabold text-[#155EEF] tabular-nums">
              Index: {totalCompetencyPct}%
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {[
              { key: "vision", label: "Strategic Vision & Long-Term Planning" },
              { key: "integrity", label: "Biblical Character & Ethical Integrity" },
              { key: "communication", label: "Public Speaking & Clear Communication" },
              { key: "stewardship", label: "Financial & Resource Stewardship" },
              { key: "delegation", label: "Team Empowerment & Delegation" },
              { key: "resilience", label: "Crisis Composure & Conflict Resolution" },
            ].map((item) => (
              <div
                key={item.key}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs font-bold text-[#0B254D] dark:text-white">
                  <span>{item.label}</span>
                  <span className="font-mono text-[#155EEF]">{scores[item.key] || 3} / 5</span>
                </div>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setScores((prev) => ({ ...prev, [item.key]: val }))}
                      className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition cursor-pointer ${
                        (scores[item.key] || 3) === val
                          ? "bg-[#155EEF] text-white"
                          : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: CASE STUDY SIMULATIONS */}
      {activeTab === "simulations" && (
        <div className="space-y-5">
          {CASE_SIMULATIONS.map((sim) => {
            const chosenIdx = simSelections[sim.id];
            const chosenOption = typeof chosenIdx === "number" ? sim.options[chosenIdx] : null;
            return (
              <div
                key={sim.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
              >
                <div className="space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[#155EEF] font-bold">
                    Interactive Leadership Simulation
                  </span>
                  <h3 className="font-display text-base font-bold text-[#0B254D] dark:text-white">
                    {sim.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {sim.scenario}
                  </p>
                </div>

                <div className="space-y-2">
                  {sim.options.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSimSelections((prev) => ({ ...prev, [sim.id]: idx }))}
                      className={`w-full text-left rounded-xl border p-3.5 text-xs font-semibold transition cursor-pointer flex items-center justify-between gap-3 ${
                        chosenIdx === idx
                          ? "border-[#155EEF] bg-[#EFF6FF] dark:bg-blue-950/50 text-[#0B254D] dark:text-blue-100"
                          : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-200"
                      }`}
                    >
                      <span>{opt.label}</span>
                      {chosenIdx === idx && <CheckCircle2 className="h-4 w-4 text-[#155EEF] shrink-0" />}
                    </button>
                  ))}
                </div>

                {chosenOption && (
                  <div className="rounded-xl border border-blue-200 dark:border-blue-800 bg-[#F4F8FF] dark:bg-blue-950/30 p-4 text-xs space-y-1">
                    <p className="font-bold text-[#0B254D] dark:text-blue-200">
                      Decision Impact Score: {chosenOption.score}/100
                    </p>
                    <p className="text-slate-700 dark:text-slate-300">{chosenOption.feedback}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 5: MENTORSHIP */}
      {activeTab === "mentorship" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <h3 className="font-display text-base font-bold text-[#0B254D] dark:text-white">
                Senior Mentors Directory
              </h3>
              <div className="space-y-2.5">
                {MENTOR_DIRECTORY.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl border p-3.5 text-xs transition ${
                      selectedMentor === m.name
                        ? "border-[#155EEF] bg-[#EFF6FF]/70 dark:bg-blue-950/40"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-[#0B254D] dark:text-white">{m.name}</p>
                        <p className="text-slate-600 dark:text-slate-300">{m.role}</p>
                        <p className="text-[11px] font-mono text-slate-400 mt-0.5">{m.availability}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedMentor(m.name)}
                        className="rounded-lg bg-[#155EEF] text-white px-3 py-1.5 font-bold cursor-pointer shrink-0"
                      >
                        Select
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <form
              onSubmit={handleSubmitMentorship}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 text-xs"
            >
              <h3 className="font-display text-base font-bold text-[#0B254D] dark:text-white">
                Request Mentorship Session
              </h3>
              <div>
                <label className="block font-semibold mb-1">Selected Mentor</label>
                <input
                  type="text"
                  readOnly
                  value={selectedMentor}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 font-semibold"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Focus Area</label>
                <select
                  value={mentorFocus}
                  onChange={(e) => setMentorFocus(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
                >
                  <option value="Strategic Ministry Leadership">Strategic Ministry Leadership</option>
                  <option value="Church & Non-Profit Governance">Church &amp; Non-Profit Governance</option>
                  <option value="Christian Entrepreneurship & Technology">Christian Entrepreneurship &amp; Technology</option>
                  <option value="Public Speaking & Preaching">Public Speaking &amp; Preaching</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Goals &amp; Questions</label>
                <textarea
                  rows={3}
                  value={mentorNote}
                  onChange={(e) => setMentorNote(e.target.value)}
                  placeholder="Share what challenge or milestone you want mentorship on..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-[#155EEF] hover:bg-[#0F49C7] text-white font-bold py-2.5 cursor-pointer"
              >
                Submit Mentorship Request
              </button>
            </form>

            {mentorshipRequests.length > 0 && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2.5 text-xs">
                <h4 className="font-bold text-[#0B254D] dark:text-white">My Mentorship Requests</h4>
                {mentorshipRequests.map((req) => (
                  <div key={req.id} className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3 space-y-1">
                    <div className="flex justify-between font-bold">
                      <span>{req.mentorName}</span>
                      <span className="text-[#155EEF]">{req.status}</span>
                    </div>
                    <p className="text-slate-500">{req.focusArea} · {req.date}</p>
                    <p className="text-slate-700 dark:text-slate-300">{req.note}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: PERSONAL DEVELOPMENT JOURNAL */}
      {activeTab === "journal" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveJournal}
            className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 text-xs"
          >
            <h3 className="font-display text-base font-bold text-[#0B254D] dark:text-white">
              New Leadership Reflection
            </h3>
            <input
              type="text"
              required
              value={journalTitle}
              onChange={(e) => setJournalTitle(e.target.value)}
              placeholder="Entry title (e.g. Weekly Team Alignment)"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2"
            />
            <textarea
              rows={4}
              required
              value={journalReflection}
              onChange={(e) => setJournalReflection(e.target.value)}
              placeholder="Key lessons learned, decisions made, or prayerful observations..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3"
            />
            <input
              type="text"
              value={journalAction}
              onChange={(e) => setJournalAction(e.target.value)}
              placeholder="Next concrete action step..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#155EEF] hover:bg-[#0F49C7] text-white font-bold py-2.5 cursor-pointer"
            >
              Save Reflection
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {journalEntries.map((entry) => (
              <div
                key={entry.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2 text-xs"
              >
                <div className="flex justify-between items-center">
                  <h4 className="font-display text-sm font-bold text-[#0B254D] dark:text-white">
                    {entry.title}
                  </h4>
                  <span className="font-mono text-[11px] text-slate-400">{entry.date}</span>
                </div>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{entry.reflection}</p>
                <p className="rounded-lg bg-[#EFF6FF] dark:bg-blue-950/40 px-3 py-2 text-[#0B254D] dark:text-blue-200 font-semibold">
                  Action Step: {entry.actionStep}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
