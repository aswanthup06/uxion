"use client";

import { useState } from "react";
import Link from "next/link";
import {
  RiArrowLeftLine,
  RiArrowRightUpLine,
  RiBriefcase4Fill,
  RiBuilding2Fill,
  RiCheckboxCircleFill,
  RiCheckLine,
  RiCloseLine,
  RiDownloadLine,
  RiExternalLinkLine,
  RiEyeFill,
  RiMailFill,
  RiMapPin2Fill,
  RiNotification3Fill,
  RiPhoneFill,
  RiShieldCheckFill,
  RiSparklingFill,
  RiTimeFill,
  RiUser3Fill,
} from "react-icons/ri";
import toast from "react-hot-toast";
import Modal from "@/app/components/Modal";

interface ProfileDetail {
  name: string;
  avatarUrl: string;
  initials: string;
  role: string;
  company: string;
  location: string;
  verified: boolean;
  about: string;
  stats?: { label: string; value: string }[];
  contact?: {
    email?: string;
    phone?: string;
    resumeUrl?: string;
    expectedSalary?: string;
    noticePeriod?: string;
  };
  profileUrl?: string;
}

interface NotificationItem {
  id: string;
  category: "hiring" | "opportunity" | "activity";
  type: "contact_request" | "basic_request" | "unlocked" | "credit_rollover" | "profile_view";
  actor: ProfileDetail;
  title: string;
  message: string;
  time: string;
  read: boolean;
  actionRequired?: boolean;
  status?: "pending" | "approved" | "declined";
}

const HR_SARAH: ProfileDetail = {
  name: "Sarah Jenkins",
  avatarUrl:
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80",
  initials: "SJ",
  role: "Talent Acquisition Lead (Design & Tech)",
  company: "Stripe",
  location: "Bengaluru · Singapore",
  verified: true,
  about:
    "Leading design and frontend engineering recruiting across APAC for Stripe. Looking for exceptional product designers and design engineers who bridge craft and code.",
  stats: [
    { label: "Open Roles", value: "4 active" },
    { label: "Company", value: "Stripe" },
    { label: "Hiring For", value: "Staff Designer" },
  ],
  contact: {
    email: "sarah.jenkins@stripe.com",
  },
};

const CANDIDATE_MEERA: ProfileDetail = {
  name: "Meera Krishnan",
  avatarUrl:
    "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80",
  initials: "MK",
  role: "Senior Design Systems Engineer",
  company: "Postman",
  location: "Hyderabad, India",
  verified: true,
  about:
    "Specialized in multi-package component libraries, WebGL animations, and accessible design system tooling. 5+ years experience building enterprise frontends.",
  stats: [
    { label: "Experience", value: "5 yrs" },
    { label: "Expected CTC", value: "₹28,00,000 / yr" },
    { label: "Notice", value: "30 days" },
  ],
  contact: {
    email: "meera.krishnan@gmail.com",
    phone: "+91 94455 12340",
    expectedSalary: "₹28,00,000 / yr",
    noticePeriod: "30 days",
    resumeUrl: "/resume.pdf",
  },
};

const HR_VIKRAM: ProfileDetail = {
  name: "Vikram Malhotra",
  avatarUrl:
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
  initials: "VM",
  role: "VP of Engineering & Product",
  company: "Razorpay",
  location: "Bengaluru, India",
  verified: true,
  about:
    "Leading merchant experience engineering at Razorpay. Building high-velocity checkout systems and design engineering architecture.",
  stats: [
    { label: "Team Size", value: "85 engineers" },
    { label: "Open Roles", value: "2 leadership" },
  ],
  contact: {
    email: "vikram.malhotra@razorpay.com",
  },
};

const ZENOWAY_SYSTEM: ProfileDetail = {
  name: "Zenoway Protection",
  avatarUrl: "",
  initials: "ZW",
  role: "Search & Rollover Guarantee",
  company: "Zenoway Talent",
  location: "Bengaluru, India",
  verified: true,
  about:
    "Automatic candidate response protection. If an unlocked candidate declines or does not respond within 7 days, your ₹5 is automatically saved as 1 Rollover Credit for your next search.",
  stats: [
    { label: "Guarantee", value: "7 Days" },
    { label: "Credit Type", value: "Rollover" },
    { label: "Fee Protection", value: "100%" },
  ],
};

const HR_PRIYA: ProfileDetail = {
  name: "Priya Nair",
  avatarUrl:
    "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80",
  initials: "PN",
  role: "Head of Product Design",
  company: "Swiggy",
  location: "Bengaluru, India",
  verified: true,
  about:
    "Directing consumer ordering flows, instamart grocery experience, and core customer journey UX across iOS and Android.",
  stats: [
    { label: "Designers", value: "24 designers" },
    { label: "Active Openings", value: "Senior UI/UX" },
  ],
  contact: {
    email: "priya.nair@swiggy.in",
  },
};

export default function NotificationsDummyPage() {
  const [filter, setFilter] = useState<"all" | "hiring" | "opportunity" | "activity">("all");
  const [selectedProfile, setSelectedProfile] = useState<ProfileDetail | null>(null);

  // Unified Notifications Feed (Both Hiring & Opportunities in One Stream)
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: "notif-1",
      category: "opportunity",
      type: "contact_request",
      actor: HR_SARAH,
      title: "Direct Contact Request",
      message:
        "Sarah (HR Lead @ Stripe) requested to connect and view your direct phone, personal email, and official ATS resume for a Staff Product Designer role.",
      time: "10 mins ago",
      read: false,
      actionRequired: true,
      status: "pending",
    },
    {
      id: "notif-2",
      category: "hiring",
      type: "unlocked",
      actor: CANDIDATE_MEERA,
      title: "Candidate Contact & Resume Unlocked!",
      message:
        "Meera Krishnan accepted your direct contact request for your Frontend opening! Phone: +91 94455 12340 · Email: meera.krishnan@gmail.com · Expected CTC: ₹28L. Resume PDF download is now active.",
      time: "25 mins ago",
      read: false,
      actionRequired: false,
    },
    {
      id: "notif-3",
      category: "opportunity",
      type: "basic_request",
      actor: HR_VIKRAM,
      title: "Salary & Notice Period Request",
      message:
        "Vikram (VP of Eng @ Razorpay) requested to view your expected CTC and notice period for an upcoming design engineering position.",
      time: "2 hours ago",
      read: false,
      actionRequired: true,
      status: "pending",
    },
    {
      id: "notif-4",
      category: "hiring",
      type: "credit_rollover",
      actor: ZENOWAY_SYSTEM,
      title: "1 Contact Rollover Credit Saved",
      message:
        "Candidate Rohan Verma was unavailable. Your ₹5 was saved as 1 Rollover Credit. You can unlock your next candidate search without paying.",
      time: "1 day ago",
      read: true,
      actionRequired: false,
    },
    {
      id: "notif-5",
      category: "activity",
      type: "profile_view",
      actor: HR_PRIYA,
      title: "Bookmarked your Profile",
      message:
        "Priya (Head of Product Design @ Swiggy) inspected your Chroma Design System work and saved your profile for upcoming H1 headcount.",
      time: "2 days ago",
      read: true,
      actionRequired: false,
    },
  ]);

  // Actions for Candidate
  const handleApprove = (notifId: string, actorName: string) => {
    setNotifications((prev) =>
      prev.map((item) =>
        item.id === notifId
          ? { ...item, actionRequired: false, read: true, status: "approved" }
          : item
      )
    );
    toast.success(`Access granted! Information shared with ${actorName}.`);
  };

  const handleDecline = (notifId: string, actorName: string) => {
    setNotifications((prev) =>
      prev.map((item) =>
        item.id === notifId
          ? { ...item, actionRequired: false, read: true, status: "declined" }
          : item
      )
    );
    toast(`Declined request from ${actorName}.`, { icon: "👋" });
  };

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    toast.success("All notifications marked as read.");
  };

  const filteredFeed = notifications.filter((item) => {
    if (filter === "hiring") return item.category === "hiring";
    if (filter === "opportunity") return item.category === "opportunity";
    if (filter === "activity") return item.category === "activity";
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen bg-surface-base text-text-primary antialiased selection:bg-brand-soft selection:text-brand">
      {/* TOP NAV BAR */}
      <header className="border-b border-border-subtle/70 bg-surface-base/90 backdrop-blur-md sticky top-0 z-20">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/profile/dummy"
              className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-border-default bg-surface-card text-text-secondary transition hover:border-brand hover:text-brand"
              title="Back to Candidate Profile"
            >
              <RiArrowLeftLine size={15} />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold text-text-primary">Notifications</h1>
                {unreadCount > 0 && (
                  <span className="text-3xs font-semibold text-brand">
                    ({unreadCount} new)
                  </span>
                )}
              </div>
              <p className="text-3xs text-text-muted">
                Zenoway Activity Feed · Tap any profile to view details
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="cursor-pointer text-xs font-medium text-text-muted transition hover:text-brand"
            >
              Mark all read
            </button>
            <span className="text-text-muted/40">·</span>
            <Link
              href="/profile/dummy"
              className="inline-flex h-8 items-center gap-1.5 rounded-control border border-border-default bg-surface-card px-3 text-xs font-semibold text-text-secondary hover:border-brand hover:text-brand"
            >
              <span>Back to Profile</span>
              <RiArrowRightUpLine size={13} />
            </Link>
          </div>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        {/* FEED FILTER PILLS */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle/70 pb-3">
          <div className="flex items-center gap-4 text-xs">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`cursor-pointer font-semibold transition ${
                filter === "all"
                  ? "text-brand border-b-2 border-brand pb-3 -mb-3"
                  : "text-text-muted hover:text-text-primary"
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter("hiring")}
              className={`cursor-pointer font-semibold transition ${
                filter === "hiring"
                  ? "text-emerald-600 border-b-2 border-emerald-600 pb-3 -mb-3 dark:text-emerald-400"
                  : "text-text-muted hover:text-text-primary"
              }`}
            >
              Hiring ({notifications.filter((n) => n.category === "hiring").length})
            </button>
            <button
              type="button"
              onClick={() => setFilter("opportunity")}
              className={`cursor-pointer font-semibold transition ${
                filter === "opportunity"
                  ? "text-brand border-b-2 border-brand pb-3 -mb-3"
                  : "text-text-muted hover:text-text-primary"
              }`}
            >
              Opportunities ({notifications.filter((n) => n.category === "opportunity").length})
            </button>
            <button
              type="button"
              onClick={() => setFilter("activity")}
              className={`cursor-pointer font-semibold transition ${
                filter === "activity"
                  ? "text-purple-600 border-b-2 border-purple-600 pb-3 -mb-3"
                  : "text-text-muted hover:text-text-primary"
              }`}
            >
              Activity ({notifications.filter((n) => n.category === "activity").length})
            </button>
          </div>

          <span className="text-2xs text-text-muted">
            All updates in one stream
          </span>
        </div>

        {/* NOTIFICATIONS LIST */}
        <div className="space-y-3">
          {filteredFeed.length === 0 ? (
            <div className="rounded-card border border-border-default bg-surface-card p-12 text-center text-xs text-text-muted">
              No notifications matching this filter.
            </div>
          ) : (
            filteredFeed.map((item) => (
              <article
                key={item.id}
                className={`group relative rounded-card border transition ${
                  item.read
                    ? "border-border-default/80 bg-surface-card/60"
                    : "border-brand/40 bg-surface-card shadow-xs ring-1 ring-brand/10"
                } p-4 sm:p-5`}
              >
                <div className="flex items-start gap-3.5 sm:gap-4">
                  {/* SENDER PROFILE AVATAR (CLICKABLE) */}
                  <button
                    type="button"
                    onClick={() => setSelectedProfile(item.actor)}
                    className="relative shrink-0 cursor-pointer transition hover:scale-105"
                    title={`View ${item.actor.name}'s profile`}
                  >
                    {item.actor.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.actor.avatarUrl}
                        alt={item.actor.name}
                        className="h-11 w-11 rounded-full object-cover ring-2 ring-surface-base shadow-subtle sm:h-12 sm:w-12"
                      />
                    ) : (
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand font-bold text-white ring-2 ring-surface-base sm:h-12 sm:w-12">
                        {item.actor.initials}
                      </div>
                    )}
                    {item.actor.verified && (
                      <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand text-[10px] text-white">
                        <RiCheckLine size={10} />
                      </span>
                    )}
                  </button>

                  {/* NOTIFICATION CONTENT */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {/* CLICKABLE SENDER NAME */}
                        <button
                          type="button"
                          onClick={() => setSelectedProfile(item.actor)}
                          className="font-bold text-text-primary hover:text-brand hover:underline cursor-pointer text-xs sm:text-sm"
                        >
                          {item.actor.name}
                        </button>
                        <span className="text-text-muted text-2xs">·</span>
                        <span className="text-2xs font-medium text-text-muted">
                          {item.actor.company}
                        </span>
                      </div>
                      <span className="text-3xs text-text-muted">{item.time}</span>
                    </div>

                    {/* CATEGORY & EVENT TITLE */}
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {item.category === "hiring" && (
                        <span className="text-3xs font-bold text-emerald-600 dark:text-emerald-400">
                          Hiring
                        </span>
                      )}
                      {item.category === "opportunity" && (
                        <span className="text-3xs font-bold text-brand">
                          Opportunity
                        </span>
                      )}
                      {item.category === "activity" && (
                        <span className="text-3xs font-medium text-text-muted">
                          Activity
                        </span>
                      )}

                      <span className="text-3xs text-text-muted">·</span>
                      <h2 className="text-xs font-semibold text-text-primary">{item.title}</h2>

                      {item.type === "contact_request" && (
                        <span className="text-3xs text-text-muted">
                          (Direct Contact)
                        </span>
                      )}
                      {item.type === "basic_request" && (
                        <span className="text-3xs text-text-muted">
                          (Salary &amp; Notice)
                        </span>
                      )}
                      {item.type === "unlocked" && (
                        <span className="text-3xs font-medium text-emerald-600 dark:text-emerald-400">
                          (Unlocked)
                        </span>
                      )}
                      {item.type === "credit_rollover" && (
                        <span className="text-3xs font-medium text-purple-600">
                          (Credit Saved)
                        </span>
                      )}
                    </div>

                    {/* MESSAGE */}
                    <p className="mt-1 text-2xs leading-relaxed text-text-secondary sm:text-xs">
                      {item.message}
                    </p>

                    {/* ACTION BUTTONS */}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {/* VIEW PROFILE BUTTON */}
                      <button
                        type="button"
                        onClick={() => setSelectedProfile(item.actor)}
                        className="inline-flex h-8 cursor-pointer items-center justify-center rounded-control border border-border-default bg-surface-base px-3 text-xs font-semibold text-text-primary transition hover:border-brand hover:text-brand"
                      >
                        View Profile
                      </button>

                      {/* CANDIDATE INBOUND APPROVAL ACTIONS */}
                      {item.actionRequired && item.status === "pending" && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleDecline(item.id, item.actor.name)}
                            className="inline-flex h-8 cursor-pointer items-center justify-center rounded-control border border-border-default bg-surface-base px-3 text-xs font-semibold text-text-secondary transition hover:bg-surface-subtle"
                          >
                            Decline
                          </button>

                          <button
                            type="button"
                            onClick={() => handleApprove(item.id, item.actor.name)}
                            className="inline-flex h-8 cursor-pointer items-center justify-center rounded-control bg-brand px-3.5 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover active:scale-[0.98]"
                          >
                            {item.type === "contact_request"
                              ? "Accept & Share Contact"
                              : "Share Details"}
                          </button>
                        </>
                      )}

                      {/* STATUS LABELS IF ALREADY ACTED UPON */}
                      {item.status === "approved" && (
                        <span className="text-2xs font-semibold text-emerald-600 dark:text-emerald-400">
                          Approved &amp; shared with {item.actor.name}
                        </span>
                      )}

                      {item.status === "declined" && (
                        <span className="text-2xs text-text-muted">
                          Declined request.
                        </span>
                      )}

                      {/* HIRING ACTIONS (DOWNLOAD RESUME PDF) */}
                      {item.category === "hiring" && item.actor.contact?.resumeUrl && (
                        <a
                          href={item.actor.contact.resumeUrl}
                          download={`${item.actor.name.replace(/\s+/g, "_")}_Resume.pdf`}
                          className="inline-flex h-8 items-center justify-center rounded-control bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 shadow-subtle transition"
                        >
                          Download Resume PDF
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </main>

      {/* =========================================================================
          PROFILE DETAIL DRAWER / MODAL (OPENS ON CLICKING AVATAR OR NAME)
         ========================================================================= */}
      <Modal
        isOpen={Boolean(selectedProfile)}
        onClose={() => setSelectedProfile(null)}
        maxWidth="lg"
        variant="auto"
        bodyClassName="p-5 sm:p-6"
        title="Profile Overview"
        description="Verified participant on Zenoway Talent Network"
      >
        {selectedProfile && (
          <div className="space-y-5">
            {/* PROFILE HEADER */}
            <div className="flex items-start gap-4 border-b border-border-subtle pb-5">
              {selectedProfile.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selectedProfile.avatarUrl}
                  alt={selectedProfile.name}
                  className="h-16 w-16 rounded-full object-cover ring-2 ring-surface-base shadow-subtle"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand text-lg font-bold text-white">
                  {selectedProfile.initials}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-text-primary sm:text-lg">
                    {selectedProfile.name}
                  </h3>
                  {selectedProfile.verified && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand">
                      <RiShieldCheckFill size={12} /> Verified
                    </span>
                  )}
                </div>

                <p className="text-xs font-medium text-brand mt-0.5">
                  {selectedProfile.role}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-3 text-2xs text-text-muted">
                  <span className="inline-flex items-center gap-1">
                    <RiBuilding2Fill size={12} />
                    {selectedProfile.company}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <RiMapPin2Fill size={12} />
                    {selectedProfile.location}
                  </span>
                </div>
              </div>
            </div>

            {/* ABOUT */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                About
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-text-secondary sm:text-sm">
                {selectedProfile.about}
              </p>
            </div>

            {/* KEY STATS */}
            {selectedProfile.stats && selectedProfile.stats.length > 0 && (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {selectedProfile.stats.map((s) => (
                  <div
                    key={s.label}
                    className="rounded-control border border-border-subtle p-2.5 text-xs"
                  >
                    <span className="text-3xs text-text-muted">{s.label}</span>
                    <p className="mt-0.5 font-bold text-text-primary">{s.value}</p>
                  </div>
                ))}
              </div>
            )}

            {/* UNLOCKED CONTACT DETAILS IF AVAILABLE */}
            {selectedProfile.contact && (
              <div className="rounded-card border border-border-default bg-surface-card p-3.5 text-xs space-y-2">
                <p className="font-semibold text-text-primary text-2xs uppercase tracking-wider">
                  Contact Information:
                </p>
                <div className="space-y-1 font-mono text-2xs">
                  {selectedProfile.contact.email && (
                    <p className="flex items-center gap-2 text-brand">
                      <RiMailFill size={12} />
                      <a href={`mailto:${selectedProfile.contact.email}`} className="hover:underline">
                        {selectedProfile.contact.email}
                      </a>
                    </p>
                  )}
                  {selectedProfile.contact.phone && (
                    <p className="flex items-center gap-2 text-text-secondary">
                      <RiPhoneFill size={12} />
                      <a href={`tel:${selectedProfile.contact.phone}`} className="hover:underline">
                        {selectedProfile.contact.phone}
                      </a>
                    </p>
                  )}
                  {selectedProfile.contact.expectedSalary && (
                    <p className="text-text-primary font-sans font-medium">
                      Expected CTC: <span className="font-bold text-brand">{selectedProfile.contact.expectedSalary}</span>
                    </p>
                  )}
                  {selectedProfile.contact.noticePeriod && (
                    <p className="text-text-primary font-sans font-medium">
                      Notice Period: <span className="font-bold text-text-primary">{selectedProfile.contact.noticePeriod}</span>
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* FOOTER ACTIONS */}
            <div className="flex items-center justify-between border-t border-border-subtle pt-4">
              {selectedProfile.profileUrl ? (
                <Link
                  href={selectedProfile.profileUrl}
                  className="inline-flex h-9 items-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse hover:bg-brand-hover"
                >
                  <span>Go to Full Profile</span>
                  <RiArrowRightUpLine size={13} />
                </Link>
              ) : (
                <span className="text-3xs text-text-muted">Verified Zenoway Employer Account</span>
              )}

              <button
                type="button"
                onClick={() => setSelectedProfile(null)}
                className="rounded-control border border-border-default px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-subtle"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
