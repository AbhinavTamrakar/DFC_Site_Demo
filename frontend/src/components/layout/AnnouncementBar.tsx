const ANNOUNCEMENTS = [
  "NFL 2027 preparations underway",
  "Fixtures to be announced",
  "Free delivery inside Kathmandu Valley",
  "Become a partner",
];

export function AnnouncementBar() {
  const group = (
    <span className="flex shrink-0 items-center">
      {ANNOUNCEMENTS.map((item) => (
        <span key={item} className="flex shrink-0 items-center">
          <span className="whitespace-nowrap px-4 sm:px-6">{item}</span>
          <span aria-hidden="true" className="text-[0.62em]">
            ✦
          </span>
        </span>
      ))}
    </span>
  );

  return (
    <div className="ticker overflow-hidden border-b-2 border-navy bg-yellow text-navy" aria-label="Club announcements">
      <div className="ticker-track py-2 font-condensed text-[0.72rem] font-bold uppercase tracking-[0.18em] sm:text-xs">
        {group}
        <span className="flex shrink-0 items-center" aria-hidden="true">
          {group}
        </span>
      </div>
    </div>
  );
}
