import React, { useState, useEffect } from "react";
import {
  Calendar,
  MapPin,
  Clock,
  Video,
  CheckCircle2,
  Plus,
  Users,
  Bell,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import { User } from "../types";

interface EventsCentreProps {
  currentUser: User | null;
  onLogIn: () => void;
  onNavigate?: (view: string) => void;
}

interface EcosystemEvent {
  id: string;
  title: string;
  category: "Leadership Conference" | "Evangelism Crusade" | "Bible Study Fellowship" | "Online Workshop" | "Academic Calendar";
  date: string;
  time: string;
  location: string;
  meetLink?: string;
  speaker: string;
  description: string;
}

const INITIAL_ECOSYSTEM_EVENTS: EcosystemEvent[] = [
  {
    id: "ev-1",
    title: "East Africa Christian Leadership & Governance Summit",
    category: "Leadership Conference",
    date: "2026-05-16",
    time: "09:00 AM EAT",
    location: "Zion Bungoma Sanctuary & Live Stream",
    meetLink: "https://meet.google.com/new",
    speaker: "Bishop Kelvin Opara Wafula",
    description: "Equipping church administrators, school heads, and civic leaders in servant governance and strategic planning.",
  },
  {
    id: "ev-2",
    title: "Western Region Gospel Crusade & Healing Revival",
    category: "Evangelism Crusade",
    date: "2026-05-23",
    time: "04:00 PM EAT",
    location: "Bungoma Municipal Grounds & Zion Connect Live",
    meetLink: "https://meet.google.com/new",
    speaker: "Zion Evangelism Missions Team",
    description: "Three-day citywide proclamation of the Gospel with worship, testimonies, and community outreach.",
  },
  {
    id: "ev-3",
    title: "AI, Full-Stack Web & Digital Publishing Workshop",
    category: "Online Workshop",
    date: "2026-05-30",
    time: "02:00 PM EAT",
    location: "Zion Computer & Technology Academy (Virtual)",
    meetLink: "https://meet.google.com/new",
    speaker: "Prof. Edwin Muliro",
    description: "Hands-on training in AI-assisted authoring, database security, and digital book publishing workflows.",
  },
  {
    id: "ev-4",
    title: "Weekly Hermeneutics & Systematic Theology Fellowship",
    category: "Bible Study Fellowship",
    date: "Every Wednesday",
    time: "07:00 PM EAT",
    location: "Zion Virtual Classroom",
    meetLink: "https://meet.google.com/new",
    speaker: "Rev. Silas Wafula",
    description: "Interactive chapter-by-chapter exposition with live Q&A and downloadable study guides.",
  },
  {
    id: "ev-5",
    title: "Term 2 Continuous Assessment & Examination Window",
    category: "Academic Calendar",
    date: "2026-06-15",
    time: "All Day",
    location: "Zion Student Portal & 8-4-4 / CBC Hub",
    speaker: "Office of the Academic Registrar",
    description: "Online CATs, practical project submissions, and final grading schedule across all six Zion Academies.",
  },
];

export default function EventsCentre({ currentUser, onLogIn, onNavigate }: EventsCentreProps) {
  const [events, setEvents] = useState<EcosystemEvent[]>(() => {
    try {
      const saved = localStorage.getItem("ZION_ECOSYSTEM_EVENTS");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return INITIAL_ECOSYSTEM_EVENTS;
  });

  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [registeredIds, setRegisteredIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("ZION_EVENT_RSVPS") || "[]");
    } catch {
      return [];
    }
  });
  const [reminderIds, setReminderIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("ZION_EVENT_REMINDERS") || "[]");
    } catch {
      return [];
    }
  });
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<EcosystemEvent["category"]>("Leadership Conference");
  const [newDate, setNewDate] = useState("2026-06-05");
  const [newTime, setNewTime] = useState("10:00 AM EAT");
  const [newLocation, setNewLocation] = useState("Zion Virtual Classroom");
  const [newSpeaker, setNewSpeaker] = useState(currentUser?.name || "Zion Faculty");
  const [newDesc, setNewDesc] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const isStaffOrAdmin = Boolean(
    currentUser &&
      ["admin", "main_admin", "sub_admin", "manager", "tutor", "faculty", "professor"].includes(
        currentUser.role.toLowerCase()
      )
  );

  useEffect(() => {
    localStorage.setItem("ZION_ECOSYSTEM_EVENTS", JSON.stringify(events));
  }, [events]);

  useEffect(() => {
    localStorage.setItem("ZION_EVENT_RSVPS", JSON.stringify(registeredIds));
  }, [registeredIds]);

  useEffect(() => {
    localStorage.setItem("ZION_EVENT_REMINDERS", JSON.stringify(reminderIds));
  }, [reminderIds]);

  const categories = [
    "All",
    "Leadership Conference",
    "Evangelism Crusade",
    "Bible Study Fellowship",
    "Online Workshop",
    "Academic Calendar",
  ];

  const visibleEvents =
    selectedCategory === "All"
      ? events
      : events.filter((ev) => ev.category === selectedCategory);

  const toggleRegister = (id: string, title: string) => {
    if (!currentUser || currentUser.role === "guest") {
      onLogIn();
      return;
    }
    const already = registeredIds.includes(id);
    setRegisteredIds((prev) => (already ? prev.filter((x) => x !== id) : [...prev, id]));
    setNotice(already ? `Registration cancelled for "${title}".` : `Seat confirmed for "${title}".`);
  };

  const toggleReminder = (id: string, title: string) => {
    const already = reminderIds.includes(id);
    setReminderIds((prev) => (already ? prev.filter((x) => x !== id) : [...prev, id]));
    setNotice(already ? `Reminder removed for "${title}".` : `Event reminder enabled for "${title}".`);
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const item: EcosystemEvent = {
      id: `ev_${Date.now()}`,
      title: newTitle.trim(),
      category: newCategory,
      date: newDate,
      time: newTime,
      location: newLocation.trim() || "Zion Virtual Classroom",
      meetLink: "https://meet.google.com/new",
      speaker: newSpeaker.trim() || "Zion Faculty",
      description: newDesc.trim() || "Official Zion Digital programme and training event.",
    };
    setEvents((prev) => [item, ...prev]);
    setNewTitle("");
    setNewDesc("");
    setShowAddForm(false);
    setNotice(`Published event "${item.title}" to the Zion Events Centre.`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 md:py-8 space-y-6 text-left">
      <section className="rounded-2xl bg-gradient-to-r from-[#0B254D] via-[#123A78] to-[#155EEF] text-white p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10px] font-mono font-bold uppercase tracking-widest text-[#F5B82E]">
            <Calendar className="h-3.5 w-3.5" />
            Zion Events &amp; Programmes Centre
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
            Crusades, Leadership Summits, Seminars &amp; Academic Dates
          </h1>
          <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed">
            Register for upcoming Christian conferences, Bible fellowships, evangelism missions, online workshops, and term calendars.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          {isStaffOrAdmin && (
            <button
              type="button"
              onClick={() => setShowAddForm((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5B82E] hover:bg-[#E5A91E] text-[#0B254D] px-4 py-2.5 text-xs font-bold cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{showAddForm ? "Close Form" : "Schedule Event"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate?.("evangelism-missions")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white px-4 py-2.5 text-xs font-bold cursor-pointer"
          >
            <span>Evangelism Centre</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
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

      {showAddForm && isStaffOrAdmin && (
        <form
          onSubmit={handleCreateEvent}
          className="rounded-2xl border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 p-5 space-y-3 text-xs shadow-xs"
        >
          <h3 className="font-display text-base font-bold text-[#0B254D] dark:text-white">
            Publish New Ecosystem Event
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Event Title *"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as any)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2"
            >
              <option value="Leadership Conference">Leadership Conference</option>
              <option value="Evangelism Crusade">Evangelism Crusade</option>
              <option value="Bible Study Fellowship">Bible Study Fellowship</option>
              <option value="Online Workshop">Online Workshop</option>
              <option value="Academic Calendar">Academic Calendar</option>
            </select>
            <input
              type="text"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              placeholder="Date (YYYY-MM-DD)"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2"
            />
            <input
              type="text"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              placeholder="Time (e.g. 10:00 AM EAT)"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2"
            />
            <input
              type="text"
              value={newLocation}
              onChange={(e) => setNewLocation(e.target.value)}
              placeholder="Location / Virtual Classroom"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2"
            />
            <input
              type="text"
              value={newSpeaker}
              onChange={(e) => setNewSpeaker(e.target.value)}
              placeholder="Speaker / Host"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2"
            />
          </div>
          <textarea
            rows={2}
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Programme overview..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#155EEF] text-white px-5 py-2 font-bold cursor-pointer"
            >
              Publish Event
            </button>
          </div>
        </form>
      )}

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
              selectedCategory === cat
                ? "bg-[#155EEF] text-white"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-[#155EEF]"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Events Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visibleEvents.map((ev) => {
          const isRegistered = registeredIds.includes(ev.id);
          const hasReminder = reminderIds.includes(ev.id);
          return (
            <div
              key={ev.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between space-y-4 shadow-2xs"
            >
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[#EFF6FF] dark:bg-blue-950/60 text-[#155EEF] dark:text-blue-300 font-mono text-[10px] font-bold uppercase px-2.5 py-0.5">
                    {ev.category}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleReminder(ev.id, ev.title)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold cursor-pointer ${
                      hasReminder
                        ? "bg-amber-50 text-amber-700 border border-amber-200"
                        : "text-slate-400 hover:text-[#155EEF]"
                    }`}
                  >
                    <Bell className="h-3.5 w-3.5" />
                    <span>{hasReminder ? "Reminder On" : "Remind Me"}</span>
                  </button>
                </div>

                <h3 className="font-display text-base font-bold text-[#0B254D] dark:text-white leading-snug">
                  {ev.title}
                </h3>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{ev.description}</p>

                <div className="space-y-1 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <p className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-[#155EEF] shrink-0" />
                    <span>{ev.date} · {ev.time}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#155EEF] shrink-0" />
                    <span>{ev.location}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-[#155EEF] shrink-0" />
                    <span>Host: {ev.speaker}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => toggleRegister(ev.id, ev.title)}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 font-bold transition cursor-pointer ${
                    isRegistered
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-[#155EEF] hover:bg-[#0F49C7] text-white"
                  }`}
                >
                  {isRegistered && <CheckCircle2 className="h-3.5 w-3.5" />}
                  <span>{isRegistered ? "Registered" : "Register"}</span>
                </button>
                {ev.meetLink && (
                  <a
                    href={ev.meetLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 font-semibold text-[#0B254D] dark:text-white hover:border-[#155EEF]"
                  >
                    <Video className="h-3.5 w-3.5 text-[#155EEF]" />
                    <span>Live</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
